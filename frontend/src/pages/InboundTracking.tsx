import { useState, useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { getLiveVehicles, getInboundMetrics } from '../services/api';
import { Truck, Info } from 'lucide-react';
import LeafletVehicleMap from '../components/LeafletVehicleMap';
import { calculateETA } from '../utils/geoUtils';

interface InboundItem {
    id: number;
    product_id: number;
    expected_qty: number;
    received_qty: number;
    product: {
        name: string;
        supplier: string;
        image_url: string;
        category: string;
    };
}

interface Shipment {
    id: number;
    shipment_number: string;
    supplier: string;
    vehicle_number: string;
    origin_location?: string;
    origin_lat?: number;
    origin_lng?: number;
    destination_location?: string;
    status: string;
    expected_arrival: string;
    current_lat: number;
    current_lng: number;
    total_items: number;
    verified_items: number;
    speed?: number;
    timestamp?: number;
    items?: InboundItem[];
}

export default function InboundTracking() {
    const [liveVehicles, setLiveVehicles] = useState<Shipment[]>([]);
    const [loading, setLoading] = useState(true);
    
    const socketRef = useRef<Socket | null>(null);

    useEffect(() => {
        loadInitialData();

        // Initialize Socket.IO
        socketRef.current = io(window.location.origin, {
            path: '/socket.io'
        });

        socketRef.current.on('connect', () => {
             console.log("Connected to tracking engine");
        });

        socketRef.current.on('location_update', (data: any) => {
            setLiveVehicles(prev => prev.map(v => {
                if (v.shipment_number === data.shipment_id || v.id.toString() === data.shipment_id) {
                    return {
                        ...v,
                        current_lat: data.lat,
                        current_lng: data.lng,
                        status: data.status,
                        speed: data.speed,
                        timestamp: data.timestamp
                    };
                }
                return v;
            }));
        });

        return () => {
            if (socketRef.current) socketRef.current.disconnect();
        };
    }, []);

    const loadInitialData = async () => {
        try {
            const [vehicles] = await Promise.all([getLiveVehicles(), getInboundMetrics()]);
            setLiveVehicles(vehicles);
        } catch (err) {
            console.error("Failed to load tracking data", err);
        } finally {
            setLoading(false);
        }
    };

    const activeShipment = liveVehicles.length > 0 ? liveVehicles[0] : null;
    const warehousePos = { lat: 17.2473, lng: 80.1514 }; // Khammam Warehouse
    
    // Calculate live proximity data
    const proximity = activeShipment ? calculateETA(
        { lat: activeShipment.current_lat, lng: activeShipment.current_lng },
        warehousePos,
        activeShipment.speed || 50
    ) : null;

    if (loading) return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '60vh', gap: 16 }}>
            <div className="animate-spin" style={{ width: 40, height: 40, border: '3px solid var(--accent)', borderTopColor: 'transparent', borderRadius: '50%' }}></div>
            <p style={{ color: 'var(--muted)', fontWeight: 500 }}>Establishing secure tracking link...</p>
        </div>
    );

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24, paddingBottom: 40 }}>

            {/* Premium Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                <div>
                     <h1 style={{ fontSize: '1.75rem', fontWeight: 800, margin: 0, letterSpacing: '-0.02em' }}>
                        Inbound Pulse
                    </h1>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 6 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.85rem', color: '#79E19B' }}>
                            <div className="w-2 h-2 rounded-full bg-[#79E19B] animate-pulse"></div>
                            Vechicle moving to Khammam
                        </div>
                        <span style={{ width: 1, height: 12, background: 'var(--border)' }}></span>
                        <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--muted)' }}>Live Inbound Tracking Active</p>
                    </div>
                </div>
                
                <div style={{ display: 'flex', gap: 12 }}>
                    <div className="glass-card px-4 py-2 flex items-center gap-2 bg-accent/10 border-accent/20">
                        <Truck size={14} className="text-accent" />
                        <span className="text-xs font-black text-accent uppercase tracking-wider">{activeShipment?.vehicle_number}</span>
                    </div>
                </div>
            </div>

            {/* Dashboard Layout */}
            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(350px, 450px) 1fr', gap: 24, height: 'calc(100vh - 180px)' }}>
                
                {/* Left Panel: Cargo Breakdown & Intelligence */}
                <div className="glass-card flex flex-col overflow-hidden" style={{ border: '1px solid rgba(255,255,255,0.06)' }}>
                    <div style={{ padding: '1.5rem', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                        <p className="text-[10px] font-black tracking-[0.2em] text-neutral-500 uppercase mb-4">Cargo Pulse • Multi-Brand</p>
                        
                        <div className="flex bg-black/20 p-1 rounded-xl" style={{ border: '1px solid rgba(255,255,255,0.04)' }}>
                            <button 
                                className="flex-1 py-2 text-xs font-bold rounded-lg bg-white/10 text-white shadow-xl"
                            >
                                WHAT'S INSIDE
                            </button>
                            <button 
                                className="flex-1 py-2 text-xs font-bold rounded-lg text-neutral-500 hover:text-neutral-300"
                            >
                                SENSORS
                            </button>
                        </div>
                    </div>

                    <div className="flex-1 overflow-y-auto custom-scrollbar" style={{ padding: '1rem' }}>
                        {activeShipment?.items?.map((item) => (
                            <div key={item.id} className="min-w-[140px] p-3 rounded-xl border border-white/5 bg-white/[0.03] backdrop-blur-md flex flex-col mb-4 hover:bg-white/[0.06] transition-all duration-300 group">
                                <div className="flex gap-4 items-center">
                                    <div className="w-16 h-16 rounded-xl bg-white/5 p-2 flex items-center justify-center overflow-hidden">
                                        <img 
                                            src={item.product.image_url} 
                                            alt={item.product.name}
                                            className="w-full h-full object-contain group-hover:scale-110 transition-transform"
                                            onError={(e) => { (e.target as any).src = "https://cdn-icons-png.flaticon.com/512/679/679821.png" }}
                                        />
                                    </div>
                                    <div className="flex-1">
                                        <div className="flex justify-between items-start">
                                            <div>
                                                <p className="text-[10px] font-black text-accent uppercase tracking-widest mb-0.5">{item.product.supplier}</p>
                                                <p className="font-bold text-sm leading-tight">{item.product.name}</p>
                                            </div>
                                            <div className="text-right">
                                                 <p className="text-[10px] font-black text-neutral-500 uppercase">Qty</p>
                                                 <p className="font-black text-lg">×{item.expected_qty}</p>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}
                        
                        {!activeShipment?.items?.length && (
                            <div className="flex flex-col items-center justify-center p-20 opacity-30">
                                <Truck size={48} />
                                <p className="mt-4 font-bold uppercase tracking-widest text-xs">Loading Cargo Info...</p>
                            </div>
                        )}
                    </div>

                    {/* Bottom Summary (Blinkit Style) */}
                    <div className="p-6 bg-accent/5 border-t border-accent/10">
                        <div className="flex justify-between items-center mb-4">
                            <span className="text-[10px] font-black text-neutral-400 uppercase tracking-widest">Total Payload</span>
                            <span className="font-black text-xl text-accent">{activeShipment?.items?.reduce((acc, curr) => acc + curr.expected_qty, 0) || 0} Sets</span>
                        </div>
                        <button className="w-full py-4 bg-accent text-black font-black text-xs uppercase tracking-[0.2em] rounded-2xl hover:brightness-110 transition-all shadow-xl shadow-accent/20">
                            Download Digital Manifest
                        </button>
                    </div>
                </div>

                {/* Right Panel: High-Fidelity Track */}
                <div className="flex-1 min-h-[400px] rounded-2xl overflow-hidden shadow-2xl border border-white/10 relative">
                    <LeafletVehicleMap 
                        shipment={activeShipment}
                    />

                    {/* Blinkit Style Live Banner */}
                    {activeShipment && proximity && (
                        <div style={{ position: 'absolute', top: 24, left: 24, right: 24, pointerEvents: 'none' }}>
                            <div className="glass-card p-6 flex items-center justify-between shadow-[0_32px_64px_-16px_rgba(0,0,0,0.6)] backdrop-blur-3xl bg-black/40 border-white/10" style={{ pointerEvents: 'auto' }}>
                                <div className="flex items-center gap-6">
                                    <div className="relative">
                                         <div className="absolute inset-0 bg-accent/40 blur-2xl animate-pulse rounded-full"></div>
                                         <div className="relative w-20 h-20 rounded-3xl bg-accent flex items-center justify-center shadow-2xl">
                                            <Truck color="#000" size={36} />
                                         </div>
                                    </div>
                                    <div>
                                        <div className="flex items-center gap-3">
                                            <span className="bg-red-500 text-white text-[10px] font-black px-2.5 py-1 rounded-lg animate-bounce shadow-lg shadow-red-500/40">LIVE</span>
                                            <p className="font-black text-3xl tracking-tighter text-white">ETA {proximity.etaMinutes} MINS</p>
                                        </div>
                                        <p className="text-neutral-400 font-bold text-sm mt-1">
                                            Moving through {activeShipment.current_lat.toFixed(2)}, {activeShipment.current_lng.toFixed(2)} • {proximity.distanceKm} km from Khammam
                                        </p>
                                    </div>
                                </div>

                                <div className="text-right flex items-center gap-6">
                                    <div className="w-px h-12 bg-white/10"></div>
                                    <div>
                                        <p className="text-neutral-500 font-black text-[10px] uppercase tracking-widest mb-1">Live Speed</p>
                                        <p className="text-4xl font-black text-accent tracking-tighter">{activeShipment.speed || 0} <span className="text-lg">KM/H</span></p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                    
                    {/* Destination Marker Callout (Overlay) */}
                    <div style={{ position: 'absolute', bottom: 32, right: 32 }}>
                         <div className="glass-card px-8 py-4 bg-black/80 border-accent/30 shadow-2xl backdrop-blur-xl rounded-3xl flex items-center gap-6">
                            <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center">
                                <Info className="text-accent" size={24} />
                            </div>
                            <div>
                                <p className="text-[10px] font-black text-neutral-500 uppercase tracking-widest">Destination</p>
                                <p className="font-black text-lg text-white">Khammam North Hub</p>
                            </div>
                         </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
