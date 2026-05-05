import React, { useEffect, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useTrackingAnimation } from '../hooks/useTrackingAnimation';

// Fix for default Leaflet icon issue in React
// @ts-ignore
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
    iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

const mapContainerStyle: React.CSSProperties = {
    width: '100%',
    height: '100%',
    borderRadius: '2rem',
    background: '#111'
};

// Component to handle map instance actions like fitBounds
function MapController({ points }: { points: [number, number][] }) {
    const map = useMap();
    
    useEffect(() => {
        if (points && points.length > 1) {
            const bounds = L.latLngBounds(points);
            map.fitBounds(bounds, { padding: [100, 100], animate: true, maxZoom: 12 });
        }
    }, [points, map]);

    return null;
}

export default function LeafletVehicleMap({ shipment }: { shipment: any }) {
    // Get smooth position and rotation for the truck
    const { interpolatedPos, rotation } = useTrackingAnimation(
        shipment ? { lat: shipment.current_lat, lng: shipment.current_lng } : null,
        2500
    );

    const originPos: [number, number] = [12.9716, 77.5946];    // Bangalore
    const destinationPos: [number, number] = [17.2473, 80.1514]; // Khammam
    const truckPos: [number, number] | null = interpolatedPos ? [interpolatedPos.lat, interpolatedPos.lng] : null;

    const allPoints = useMemo(() => {
        const pts: [number, number][] = [originPos, destinationPos];
        if (truckPos) pts.push(truckPos);
        return pts;
    }, [truckPos]);

    // Custom Icons using DivIcon for premium look
    const warehouseIcon = L.divIcon({
        html: `
            <div style="width: 40px; height: 40px; background: #1e293b; border-radius: 12px; display: flex; align-items: center; justify-content: center; box-shadow: 0 0 20px rgba(0,0,0,0.5); border: 2px solid var(--accent);">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
                    <polyline points="9 22 9 12 15 12 15 22"></polyline>
                </svg>
            </div>
        `,
        className: 'custom-warehouse-icon',
        iconSize: [40, 40],
        iconAnchor: [20, 20]
    });

    const destinationIcon = L.divIcon({
        html: `
            <div style="width: 40px; height: 40px; background: var(--accent); border-radius: 12px; display: flex; align-items: center; justify-content: center; box-shadow: 0 0 20px var(--accent-glow); border: 2px solid rgba(255,255,255,0.2);">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                    <circle cx="12" cy="10" r="3"></circle>
                </svg>
            </div>
        `,
        className: 'custom-dest-icon',
        iconSize: [40, 40],
        iconAnchor: [20, 20]
    });

    const truckIcon = useMemo(() => {
        return L.divIcon({
            html: `
                <div style="transform: rotate(${rotation}deg); transition: transform 0.2s ease; width: 50px; height: 50px; background: #fff; border-radius: 14px; display: flex; align-items: center; justify-content: center; box-shadow: 0 10px 30px rgba(0,0,0,0.4); border: 2px solid var(--accent);">
                    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"></path>
                        <path d="M15 18H9"></path>
                        <path d="M19 18h2a1 1 0 0 0 1-1v-5l-4-3h-4v7a2 2 0 0 0 2 2Z"></path>
                        <circle cx="7" cy="18" r="2"></circle>
                        <circle cx="17" cy="18" r="2"></circle>
                    </svg>
                </div>
            `,
            className: 'custom-truck-icon',
            iconSize: [50, 50],
            iconAnchor: [25, 25]
        });
    }, [rotation]);

    return (
        <div style={mapContainerStyle}>
            <MapContainer
                center={originPos}
                zoom={6}
                style={{ width: '100%', height: '100%', borderRadius: '2rem' }}
                zoomControl={false}
                attributionControl={false}
            >
                <TileLayer url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png" />

                <MapController points={allPoints} />

                {/* Origin Marker */}
                <Marker position={originPos} icon={warehouseIcon}>
                    <Popup>
                        <div className="p-1">
                            <p className="font-bold text-sm">Bangalore Warehouse</p>
                            <p className="text-xs text-neutral-500">Origin Point</p>
                        </div>
                    </Popup>
                </Marker>

                {/* Destination Marker */}
                <Marker position={destinationPos} icon={destinationIcon}>
                    <Popup>
                        <div className="p-1">
                            <p className="font-bold text-sm">Khammam Hub</p>
                            <p className="text-xs text-neutral-500">Final Destination</p>
                        </div>
                    </Popup>
                </Marker>

                {/* Animated Truck Marker */}
                {truckPos && (
                    <Marker position={truckPos} icon={truckIcon}>
                        <Popup>
                            <div className="p-2 min-w-[150px]">
                                <p className="font-bold border-b pb-1 mb-2 text-black">{shipment?.vehicle_number}</p>
                                <p className="text-xs text-black font-bold">MODE: {shipment?.status}</p>
                                <p className="text-xs text-accent font-black">SPEED: {shipment?.speed || 0} KM/H</p>
                            </div>
                        </Popup>
                    </Marker>
                )}
            </MapContainer>
        </div>
    );
}
