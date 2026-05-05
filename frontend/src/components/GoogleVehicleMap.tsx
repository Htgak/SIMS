import React, { useMemo, useState } from 'react';
import { GoogleMap, useJsApiLoader, Marker, Polyline, InfoWindow } from '@react-google-maps/api';
import { useTrackingAnimation } from '../hooks/useTrackingAnimation';
import { Navigation } from 'lucide-react';

const mapContainerStyle = {
    width: '100%',
    height: '100%',
    borderRadius: '1.25rem'
};

const darkMapStyle = [
    { elementStyle: 'geometry', stylers: [{ color: '#212121' }] },
    { elementStyle: 'labels.icon', stylers: [{ visibility: 'off' }] },
    { elementStyle: 'labels.text.fill', stylers: [{ color: '#757575' }] },
    { elementStyle: 'labels.text.stroke', stylers: [{ color: '#212121' }] },
    { featureType: 'administrative', elementStyle: 'geometry', stylers: [{ color: '#757575' }] },
    { featureType: 'administrative.country', elementStyle: 'labels.text.fill', stylers: [{ color: '#9e9e9e' }] },
    { featureType: 'administrative.land_parcel', stylers: [{ visibility: 'off' }] },
    { featureType: 'administrative.locality', elementStyle: 'labels.text.fill', stylers: [{ color: '#bdbdbd' }] },
    { featureType: 'poi', elementStyle: 'labels.text.fill', stylers: [{ color: '#757575' }] },
    { featureType: 'poi.park', elementStyle: 'geometry', stylers: [{ color: '#181818' }] },
    { featureType: 'poi.park', elementStyle: 'labels.text.fill', stylers: [{ color: '#616161' }] },
    { featureType: 'poi.park', elementStyle: 'labels.text.stroke', stylers: [{ color: '#1b1b1b' }] },
    { featureType: 'road', elementStyle: 'geometry.fill', stylers: [{ color: '#2c2c2c' }] },
    { featureType: 'road', elementStyle: 'labels.text.fill', stylers: [{ color: '#8a8a8a' }] },
    { featureType: 'road.arterial', elementStyle: 'geometry', stylers: [{ color: '#373737' }] },
    { featureType: 'road.highway', elementStyle: 'geometry', stylers: [{ color: '#3c3c3c' }] },
    { featureType: 'road.highway.controlled_access', elementStyle: 'geometry', stylers: [{ color: '#4e4e4e' }] },
    { featureType: 'road.local', elementStyle: 'labels.text.fill', stylers: [{ color: '#616161' }] },
    { featureType: 'transit', elementStyle: 'labels.text.fill', stylers: [{ color: '#757575' }] },
    { featureType: 'water', elementStyle: 'geometry', stylers: [{ color: '#000000' }] },
    { featureType: 'water', elementStyle: 'labels.text.fill', stylers: [{ color: '#3d3d3d' }] },
];

interface GoogleVehicleMapProps {
    shipment: any;
    apiKey: string;
    routePoints?: Array<{ lat: number, lng: number }>;
}

export default function GoogleVehicleMap({ shipment, apiKey, routePoints }: GoogleVehicleMapProps) {
    const { isLoaded, loadError } = useJsApiLoader({
        id: 'google-map-script',
        googleMapsApiKey: apiKey,
        libraries: ['places'] as any
    });

    const [selectedTruck, setSelectedTruck] = useState<any>(null);

    // Get smooth position and rotation for the truck
    const { interpolatedPos, rotation } = useTrackingAnimation(
        shipment ? { lat: shipment.current_lat, lng: shipment.current_lng } : null,
        2500 // Animation duration matches simulation freq
    );

    const warehousePos = useMemo(() => ({ lat: 17.3850, lng: 78.4867 }), []);

    const zoom = 13;

    const onLoad = React.useCallback(function callback(mapInstance: any) {
        const bounds = new window.google.maps.LatLngBounds();
        if (shipment?.current_lat) bounds.extend({ lat: shipment.current_lat, lng: shipment.current_lng });
        bounds.extend(warehousePos);
        mapInstance.fitBounds(bounds);
    }, [shipment, warehousePos]);

    const onUnmount = React.useCallback(function callback() {
    }, []);

    // Fallback UI for missing/invalid API key
    if (!isLoaded || loadError || !apiKey || apiKey === "YOUR_GOOGLE_MAPS_API_KEY") {
        return (
            <div className="glass-card h-full flex flex-col items-center justify-center relative overflow-hidden bg-black/40">
                {/* Decorative Grid Mesh */}
                <div className="absolute inset-0 opacity-10" style={{ 
                    backgroundImage: `linear-gradient(var(--accent) 1px, transparent 1px), linear-gradient(90deg, var(--accent) 1px, transparent 1px)`,
                    backgroundSize: '40px 40px'
                }}></div>
                
                <div className="z-10 flex flex-col items-center gap-6 p-8 text-center max-w-md">
                    <div className="relative">
                        <div className="absolute inset-0 bg-accent/20 blur-3xl rounded-full"></div>
                        <div className="w-24 h-24 rounded-3xl bg-surface1 flex items-center justify-center border border-white/10 shadow-2xl">
                            <Navigation size={48} color="var(--accent)" className="animate-pulse" />
                        </div>
                    </div>
                    
                    <div>
                        <h3 className="text-xl font-bold mb-2">Tracking Engine Ready</h3>
                        <p className="text-sm text-neutral-400 mb-6 font-medium">
                            The high-fidelity tracking system is active. Add your Google Maps API key to see the road-accurate live feed.
                        </p>
                        
                        <div className="p-4 bg-white/5 rounded-2xl border border-white/5 flex flex-col gap-3">
                            <div className="flex items-center justify-between">
                                <span className="text-[10px] font-black uppercase text-neutral-500 tracking-widest">Active Link</span>
                                <span className="text-[10px] font-black text-accent bg-accent/10 px-2 py-0.5 rounded">CONNECTED</span>
                            </div>
                            <div className="flex items-center justify-between">
                                <span className="text-[10px] font-black uppercase text-neutral-500 tracking-widest">Vehicle</span>
                                <span className="text-xs font-bold">{shipment?.vehicle_number || "Awaiting..."}</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Animated "Simulation Trace" Overlay */}
                <div className="absolute bottom-12 left-0 right-0 flex justify-center opacity-20 pointer-events-none">
                    <div className="flex gap-2">
                        {[1, 2, 3, 4, 5].map(i => (
                            <div key={i} className="w-2 h-2 rounded-full bg-accent animate-ping" style={{ animationDelay: `${i * 0.2}s` }}></div>
                        ))}
                    </div>
                </div>
            </div>
        );
    }

    return (
        <GoogleMap
            mapContainerStyle={mapContainerStyle}
            center={interpolatedPos || warehousePos}
            zoom={zoom}
            onLoad={onLoad}
            onUnmount={onUnmount}
            options={{
                styles: darkMapStyle,
                disableDefaultUI: true,
                zoomControl: true,
            }}
        >
            {/* Route Polyline (Full path) */}
            {routePoints && routePoints.length > 0 && (
                <Polyline
                    path={routePoints}
                    options={{
                        strokeColor: '#79E19B',
                        strokeOpacity: 0.3,
                        strokeWeight: 4,
                    }}
                />
            )}

            {/* Warehouse Marker */}
            <Marker
                position={warehousePos}
                icon={{
                    url: 'https://cdn-icons-png.flaticon.com/512/2891/2891415.png', // Warehouse icon
                    scaledSize: new google.maps.Size(40, 40),
                }}
            />

            {/* Animated Truck Marker */}
            {interpolatedPos && (
                <Marker
                    position={interpolatedPos}
                    onClick={() => setSelectedTruck(shipment)}
                    icon={{
                        path: 'M20 10V17H18V10H20M15 10V17H13V10H15M1 10V17H3V10H1M10 10V17H8V10H10M5 10V17H3V10H5M23 11V16H21V11H23M17 11V16H15V11H17M11 11V16H9V11H11M6 11V16H4V11H6M0 11V16H2V11H0M24 12V15H22V12H24M18 12V15H16V12H18M12 12V15H10V12H12M7 12V15H5V12H7M1 12V15H3V12H1Z', 
                        fillColor: '#79E19B',
                        fillOpacity: 1,
                        anchor: { x: 12, y: 12 } as any,
                        rotation: rotation,
                        scale: 2,
                        strokeColor: '#111',
                        strokeWeight: 1,
                    }}
                />
            )}

            {selectedTruck && (
                <InfoWindow
                    position={interpolatedPos || warehousePos}
                    onCloseClick={() => setSelectedTruck(null)}
                >
                    <div className="p-2 text-black min-w-[150px]">
                        <p className="font-bold border-b pb-1 mb-2">{shipment.vehicle_number}</p>
                        <p className="text-xs">Speed: {shipment.speed || 0} km/h</p>
                        <p className="text-xs">Status: {shipment.status}</p>
                    </div>
                </InfoWindow>
            )}
        </GoogleMap>
    );
}
