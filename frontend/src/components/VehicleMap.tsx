import { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Truck } from 'lucide-react';
import { getBearing } from '../utils/geoUtils';

// Filter for dark map theme
const MAP_THEME_CLASS = "map-dark-filter";

// Fix for default marker icons
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
    iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

interface Vehicle {
    shipment_number: string;
    vehicle_number: string;
    current_lat?: number;
    current_lng?: number;
    origin_location?: string;
    origin_lat?: number;
    origin_lng?: number;
    supplier: string;
    status: string;
    expected_arrival: string;
    speed_kmh?: number;
}

interface VehicleMapProps {
    vehicles: Vehicle[];
    isDemo?: boolean;
}

/**
 * Animated Marker component that handles smooth movement and rotation
 */
function AnimatedVehicleMarker({ vehicle }: { vehicle: Vehicle }) {
    const [pos, setPos] = useState<[number, number]>([vehicle.current_lat || 0, vehicle.current_lng || 0]);
    const [rotation, setRotation] = useState(0);
    const prevPosRef = useRef<[number, number]>([vehicle.current_lat || 0, vehicle.current_lng || 0]);

    useEffect(() => {
        const newLat = vehicle.current_lat || 0;
        const newLng = vehicle.current_lng || 0;

        if (newLat !== prevPosRef.current[0] || newLng !== prevPosRef.current[1]) {
            // Calculate bearing for rotation
            const bearing = getBearing(prevPosRef.current[0], prevPosRef.current[1], newLat, newLng);
            if (bearing !== 0) setRotation(bearing);

            // Update position (CSS transition handles the actual sliding)
            setPos([newLat, newLng]);
            prevPosRef.current = [newLat, newLng];
        }
    }, [vehicle.current_lat, vehicle.current_lng]);

    const truckIcon = new L.DivIcon({
        html: `
            <div class="relative">
                <div class="pulse-ring"></div>
                <div class="truck-marker marker-float" style="transform: rotate(${rotation}deg); background: rgba(121,225,155,0.15); border: 2px solid var(--accent, #79E19B); border-radius: 12px; width: 44px; height: 44px; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 20px rgba(121,225,155,0.4); backdrop-filter: blur(4px);">
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--accent, #79E19B)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2" />
                        <path d="M15 18H9" />
                        <path d="M19 18h2a1 1 0 0 0 1-1v-5l-4-4h-3v10" />
                        <circle cx="7" cy="18" r="2" />
                        <circle cx="17" cy="18" r="2" />
                    </svg>
                    <div style="position: absolute; top: -8px; transform: rotate(${-rotation}deg);">
                         <div style="background: var(--accent); color: #111; font-size: 10px; font-weight: 800; padding: 2px 6px; border-radius: 4px; box-shadow: 0 2px 4px rgba(0,0,0,0.3); white-space: nowrap;">
                            ${vehicle.vehicle_number}
                         </div>
                    </div>
                </div>
            </div>
        `,
        className: 'custom-truck-container',
        iconSize: [44, 44],
        iconAnchor: [22, 22],
        popupAnchor: [0, -22]
    });

    return (
        <Marker position={pos} icon={truckIcon}>
            <Popup>
                <div className="text-sm min-w-[200px] p-1">
                    <div className="font-bold text-blue-400 flex items-center gap-2 mb-3 border-bottom border-white/10 pb-2">
                        <Truck size={18} />
                        <span className="tracking-tight">{vehicle.vehicle_number}</span>
                    </div>
                    <div className="space-y-2 text-xs">
                        <div className="flex justify-between">
                            <span className="text-slate-400">Shipment:</span>
                            <span className="font-medium text-white">${vehicle.shipment_number}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-slate-400">Supplier:</span>
                            <span className="font-medium text-white">${vehicle.supplier}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-slate-400">Origin:</span>
                            <span className="font-medium text-white">${vehicle.origin_location}</span>
                        </div>
                        <div className="mt-3 pt-2 border-t border-white/5 space-y-2">
                             <div className="flex justify-between items-center">
                                <span className="text-slate-400">Status:</span>
                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                    vehicle.status === 'IN_TRANSIT' ? 'bg-green-500/20 text-green-400' :
                                    'bg-blue-500/20 text-blue-400'
                                }`}>
                                    ${vehicle.status}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-slate-400">Arrival:</span>
                                <span className="font-medium text-white">${new Date(vehicle.expected_arrival).toLocaleTimeString()}</span>
                            </div>
                        </div>
                    </div>
                </div>
            </Popup>
        </Marker>
    );
}

function MapStyler() {
    const map = useMap();
    useEffect(() => {
        const container = map.getContainer();
        container.classList.add(MAP_THEME_CLASS);
        return () => container.classList.remove(MAP_THEME_CLASS);
    }, [map]);
    return null;
}

function VehicleRouteLine({ vehicle, warehouseLocation }: { vehicle: Vehicle, warehouseLocation: [number, number] }) {
    const [routePoints, setRoutePoints] = useState<[number, number][]>([]);

    useEffect(() => {
        let mounted = true;
        const fetchRoute = async () => {
            if (!vehicle.current_lat || !vehicle.current_lng) return;

            const current: [number, number] = [vehicle.current_lat, vehicle.current_lng];
            const origin: [number, number] = vehicle.origin_lat && vehicle.origin_lng
                ? [vehicle.origin_lat, vehicle.origin_lng]
                : current;

            try {
                const res = await fetch(`https://router.project-osrm.org/route/v1/driving/${origin[1]},${origin[0]};${current[1]},${current[0]};${warehouseLocation[1]},${warehouseLocation[0]}?overview=full&geometries=geojson`);
                const data = await res.json();

                if (mounted && data.routes?.[0]) {
                    const coords = data.routes[0].geometry.coordinates.map((c: [number, number]) => [c[1], c[0]]);
                    setRoutePoints(coords);
                }
            } catch (err) {
                if (mounted) setRoutePoints([origin, current, warehouseLocation]);
            }
        };
        fetchRoute();
        return () => { mounted = false; };
    }, [vehicle.current_lat, vehicle.current_lng, vehicle.origin_lat, vehicle.origin_lng, warehouseLocation[0], warehouseLocation[1]]);

    if (routePoints.length === 0) return null;

    return (
        <>
            {/* Background path */}
            <Polyline
                positions={routePoints}
                pathOptions={{
                    color: 'rgba(255,255,255,0.1)',
                    weight: 6,
                }}
            />
            {/* Animated Flow Line */}
            <Polyline
                positions={routePoints}
                className="animated-route-line"
                pathOptions={{
                    color: 'var(--accent)',
                    weight: 3,
                    opacity: 0.8,
                    lineCap: 'round',
                }}
            />
        </>
    );
}

const warehouseIcon = new L.DivIcon({
    html: `
        <div style="background: rgba(239,68,68,0.15); border: 2px solid #ef4444; border-radius: 50%; width: 40px; height: 40px; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 12px rgba(239,68,68,0.4); backdrop-filter: blur(4px);">
            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M3 21V8l9-4 9 4v13"/>
                <path d="M13 21v-8h-2v8"/>
            </svg>
        </div>
    `,
    className: 'warehouse-marker',
    iconSize: [40, 40],
    iconAnchor: [20, 20],
});

export default function VehicleMap({ vehicles }: VehicleMapProps) {
    const warehouseLocation: [number, number] = [17.3850, 78.4867];
    const validVehicles = vehicles.filter(v => v.current_lat !== undefined && v.current_lng !== undefined);

    if (validVehicles.length === 0) {
        return (
            <div className="glass-card h-full min-h-[400px] flex items-center justify-center p-6 border-0">
                <div className="text-center">
                    <div className="w-16 h-16 rounded-2xl bg-white/5 flex items-center justify-center mx-auto mb-6">
                        <Truck className="text-slate-500" size={32} />
                    </div>
                    <p className="text-slate-400 font-medium">No live vehicles found</p>
                </div>
            </div>
        );
    }

    return (
        <div className="w-full h-full relative overflow-hidden rounded-2xl">
            <MapContainer
                center={warehouseLocation}
                zoom={5}
                style={{ height: '100%', width: '100%', borderRadius: '1rem' }}
                zoomControl={false}
            >
                <MapStyler />
                <TileLayer
                    attribution='&copy; OSM'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />

                <Marker position={warehouseLocation} icon={warehouseIcon}>
                    <Popup>
                        <div className="text-xs font-bold text-red-500 uppercase tracking-widest">
                            Central Warehouse
                        </div>
                    </Popup>
                </Marker>

                {validVehicles.map(vehicle => (
                    <div key={vehicle.shipment_number}>
                        <VehicleRouteLine vehicle={vehicle} warehouseLocation={warehouseLocation} />
                        <AnimatedVehicleMarker vehicle={vehicle} />
                    </div>
                ))}
            </MapContainer>

            {/* Floating Control Overlay */}
            <div className="absolute bottom-6 right-6 z-[1000] flex flex-col gap-3">
                 <div className="glass-card p-3 backdrop-blur-xl bg-black/40 border-white/10 shadow-2xl">
                    <div className="flex items-center gap-3">
                        <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
                        <span className="text-[11px] font-bold text-white uppercase tracking-tighter">Live Traffic Feed</span>
                    </div>
                 </div>
            </div>
        </div>
    );
}

