import asyncio
import random
import time
import requests
from datetime import datetime, timedelta
from typing import List, Dict, Any
from backend.app.core.config import settings

# OSRM Public API
OSRM_BASE_URL = "http://router.project-osrm.org/route/v1/driving/"
# Nominatim for free geocoding
NOMINATIM_URL = "https://nominatim.openstreetmap.org/search"

class TrackingService:
    def __init__(self, sio):
        self.sio = sio
        self.active_simulations = {}
        # Simple cache for geocoding (to respect Nominatim usage policy)
        self._geo_cache = {
            "Bangalore": {"lat": 12.9716, "lng": 77.5946},
            "Hyderabad": {"lat": 17.3850, "lng": 78.4867},
            "Chennai": {"lat": 13.0827, "lng": 80.2707},
            "Mumbai": {"lat": 19.0760, "lng": 72.8777}
        }

    async def geocode(self, query: str) -> Dict[str, float]:
        """
        Geocodes a string to lat/lng using Nominatim.
        """
        if query in self._geo_cache:
            return self._geo_cache[query]

        try:
            params = {
                "q": query,
                "format": "json",
                "limit": 1
            }
            headers = {"User-Agent": "SIOML-App/0.1.0"}
            response = requests.get(NOMINATIM_URL, params=params, headers=headers)
            data = response.json()
            if data:
                result = {"lat": float(data[0]["lat"]), "lng": float(data[0]["lon"])}
                self._geo_cache[query] = result
                return result
        except Exception as e:
            print(f"Geocoding error for {query}: {e}")
        
        return None

    async def get_route(self, origin: str, destination: str) -> List[Dict[str, float]]:
        """
        Fetches route from OSRM Directions API (OpenStreetMap).
        Returns a list of lat/lng coordinates.
        """
        # Geocode if inputs are names
        origin_geo = await self.geocode(origin)
        dest_geo = await self.geocode(destination)

        if not origin_geo or not dest_geo:
            # Fallback mock route if geocoding fails
            return [
                {"lat": 17.3850, "lng": 78.4867},
                {"lat": 17.3950, "lng": 78.4967},
                {"lat": 17.4050, "lng": 78.5067},
                {"lat": 17.4150, "lng": 78.5167},
                {"lat": 17.4250, "lng": 78.4867},
            ]

        try:
            # OSRM uses {lng},{lat};{lng},{lat}
            coords = f"{origin_geo['lng']},{origin_geo['lat']};{dest_geo['lng']},{dest_geo['lat']}"
            params = {
                "overview": "full",
                "geometries": "geojson"
            }
            response = requests.get(f"{OSRM_BASE_URL}{coords}", params=params)
            data = response.json()
            
            if data.get("code") != "Ok" or not data.get("routes"):
                print(f"OSRM error: {data.get('code')}")
                return []

            # Extract coordinates from GeoJSON
            # Coordinates are [lng, lat]
            geometry = data["routes"][0]["geometry"]["coordinates"]
            points = [{"lat": p[1], "lng": p[0]} for p in geometry]
            
            return points
        except Exception as e:
            print(f"Error fetching route from OSRM: {e}")
            return []

    async def start_simulation(self, shipment_id: str, origin: str, destination: str):
        """
        Starts a task to simulate truck movement.
        """
        if shipment_id in self.active_simulations:
            return

        route = await self.get_route(origin, destination)
        if not route:
            return

        task = asyncio.create_task(self._run_simulation(shipment_id, route))
        self.active_simulations[shipment_id] = task

    async def _run_simulation(self, shipment_id: str, route: List[Dict[str, float]]):
        """
        Internal loop to stream coordinates.
        """
        try:
            total_points = len(route)
            # Sample every Nth point to speed up simulation for demo
            # OSRM returns many points, we don't need to step through all of them if the route is long
            step_size = max(1, total_points // 100) 
            sampled_route = route[::step_size]
            if sampled_route[-1] != route[-1]:
                sampled_route.append(route[-1])

            total_sampled = len(sampled_route)
            for i in range(total_sampled - 1):
                start_pt = sampled_route[i]
                end_pt = sampled_route[i+1]
                
                # Sub-segment steps (for smoother movement even with low frequency)
                sub_steps = 5
                for s in range(sub_steps):
                    # Linear interpolation for sub-step
                    curr_lat = start_pt['lat'] + (end_pt['lat'] - start_pt['lat']) * (s / sub_steps)
                    curr_lng = start_pt['lng'] + (end_pt['lng'] - start_pt['lng']) * (s / sub_steps)
                    
                    # Add slight jitter (GPS noise)
                    curr_lat += random.uniform(-0.00005, 0.00005)
                    curr_lng += random.uniform(-0.00005, 0.00005)

                    # Emit update
                    await self.sio.emit('location_update', {
                        'shipment_id': shipment_id,
                        'lat': curr_lat,
                        'lng': curr_lng,
                        'speed': random.randint(40, 65),
                        'status': 'IN_TRANSIT',
                        'timestamp': time.time()
                    })

                    # Faster interval for demo (sampled route is shorter)
                    sleep_time = random.uniform(0.5, 1.2)
                    await asyncio.sleep(sleep_time)

            # Final arrival emit
            await self.sio.emit('location_update', {
                'shipment_id': shipment_id,
                'lat': route[-1]['lat'],
                'lng': route[-1]['lng'],
                'status': 'ARRIVING',
                'timestamp': time.time()
            })

        except Exception as e:
            print(f"Simulation error for {shipment_id}: {e}")
        finally:
            self.active_simulations.pop(shipment_id, None)

    def stop_simulation(self, shipment_id: str):
        if shipment_id in self.active_simulations:
            self.active_simulations[shipment_id].cancel()
