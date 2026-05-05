import { useEffect, useMemo, useRef, useState } from 'react';
import { Camera, Wifi, WifiOff, Maximize2, Minimize2 } from 'lucide-react';

interface CameraConfig {
    id: string;
    name: string;
    status: 'online' | 'offline' | 'loading';
    cameraIndex?: number;
    streamUrl?: string;
}

interface CameraStatusResponse {
    available: boolean;
    cameras?: Array<{
        id?: string;
        name?: string;
        camera_index?: number;
        status?: 'online' | 'offline' | 'loading';
    }>;
}

const CAMERA_API_BASE = 'http://localhost:8000/api/v1/camera';
const CAMERA_POLL_MS = 60000;

export default function LiveCamera() {
    const [cameras, setCameras] = useState<CameraConfig[]>([]);
    const [selectedCameraId, setSelectedCameraId] = useState<string | null>(null);
    const [pendingCameraId, setPendingCameraId] = useState<string | null>(null);
    const [time, setTime] = useState(new Date().toLocaleTimeString());
    const [isLoading, setIsLoading] = useState(true);
    const [streamVersion, setStreamVersion] = useState(0);
    const switchTimerRef = useRef<number | null>(null);

    useEffect(() => {
        void checkCameraStatus(true);
        const poll = setInterval(() => { void checkCameraStatus(false); }, CAMERA_POLL_MS);
        return () => clearInterval(poll);
    }, []);

    useEffect(() => {
        const t = setInterval(() => setTime(new Date().toLocaleTimeString()), 1000);
        return () => clearInterval(t);
    }, []);

    useEffect(() => {
        return () => {
            if (switchTimerRef.current) {
                window.clearTimeout(switchTimerRef.current);
            }
        };
    }, []);

    useEffect(() => {
        if (selectedCameraId && !cameras.some((cam) => cam.id === selectedCameraId)) {
            setSelectedCameraId(null);
        }
    }, [cameras, selectedCameraId]);

    const checkCameraStatus = async (showLoading: boolean) => {
        if (showLoading) {
            setIsLoading(true);
        }

        try {
            const res = await fetch(`${CAMERA_API_BASE}/camera-status`);
            if (!res.ok) {
                throw new Error(`Camera status request failed: ${res.status}`);
            }

            const data: CameraStatusResponse = await res.json();
            const discovered = Array.isArray(data.cameras) ? data.cameras : [];

            const nextCameras: CameraConfig[] = discovered
                .filter((camera) => typeof camera.camera_index === 'number')
                .map((camera) => {
                    const cameraIndex = camera.camera_index as number;
                    return {
                        id: camera.id || `cam-${cameraIndex}`,
                        name: camera.name || `Camera ${cameraIndex + 1}`,
                        status: camera.status === 'offline' ? 'offline' : 'online',
                        cameraIndex,
                        streamUrl: `${CAMERA_API_BASE}/live-feed/${cameraIndex}`,
                    };
                });

            setCameras((prev) => {
                if (nextCameras.length === 0 && prev.length > 0) {
                    return prev;
                }
                const unchanged =
                    prev.length === nextCameras.length &&
                    prev.every((camera, idx) =>
                        camera.id === nextCameras[idx].id &&
                        camera.status === nextCameras[idx].status &&
                        camera.cameraIndex === nextCameras[idx].cameraIndex &&
                        camera.streamUrl === nextCameras[idx].streamUrl
                    );
                if (unchanged) {
                    return prev;
                }
                return nextCameras;
            });
        } catch {
            setCameras((prev) => prev);
        } finally {
            if (showLoading) {
                setIsLoading(false);
            }
        }
    };

    const features = useMemo(() => [
        { label: 'Object Detection', desc: 'RF-DETR labels and boxes for visible objects in real time', color: '#3b82f6' },
    ], []);

    const onlineCount = cameras.filter((c) => c.status === 'online').length;
    const selectedCamera = selectedCameraId ? cameras.find((c) => c.id === selectedCameraId) : null;
    const isSwitchingToFullView = pendingCameraId !== null && selectedCameraId === null;

    const openFullView = (cameraId: string) => {
        if (switchTimerRef.current) {
            window.clearTimeout(switchTimerRef.current);
            switchTimerRef.current = null;
        }

        setPendingCameraId(cameraId);
        switchTimerRef.current = window.setTimeout(() => {
            setSelectedCameraId(cameraId);
            setPendingCameraId(null);
            setStreamVersion(Date.now());
            switchTimerRef.current = null;
        }, 300);
    };

    const closeFullView = () => {
        if (switchTimerRef.current) {
            window.clearTimeout(switchTimerRef.current);
            switchTimerRef.current = null;
        }
        setPendingCameraId(null);
        setSelectedCameraId(null);
        setStreamVersion(Date.now());
    };

    const renderCameraFeed = (cam: CameraConfig, isFullView: boolean) => {
        const isOnline = cam.status === 'online';
        const streamSrc = isFullView
            ? `${cam.streamUrl}?ai=1&priority=high&v=${streamVersion}`
            : `${cam.streamUrl}?ai=1&v=0`;

        return (
            <div
                key={cam.id}
                className={`glass-card ${!isFullView ? 'glass-card-hover' : ''}`}
                style={{
                    padding: 0,
                    overflow: 'hidden',
                    position: 'relative',
                    height: isFullView ? 'min(70vh, 600px)' : '240px',
                    cursor: !isFullView ? 'pointer' : 'default',
                    display: 'flex',
                    flexDirection: 'column',
                    ...(isFullView ? { borderRadius: '1.25rem', marginBottom: '1.5rem' } : {}),
                }}
                onClick={() => {
                    if (!isFullView) {
                        openFullView(cam.id);
                    }
                }}
            >
                <div
                    style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        right: 0,
                        background: 'linear-gradient(to bottom, rgba(0,0,0,0.8), transparent)',
                        padding: '12px 16px 24px',
                        zIndex: 10,
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                    }}
                >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <Camera size={16} color="var(--muted)" />
                        <span
                            style={{
                                fontWeight: 600,
                                fontSize: '0.9rem',
                                color: '#fff',
                                textShadow: '0 2px 4px rgba(0,0,0,0.5)',
                            }}
                        >
                            {cam.name}
                        </span>
                    </div>
                    {!isFullView ? (
                        <div style={{ background: 'rgba(255,255,255,0.1)', padding: '6px', borderRadius: 8, display: 'flex' }}>
                            <Maximize2 size={16} color="rgba(255,255,255,0.8)" />
                        </div>
                    ) : (
                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                closeFullView();
                            }}
                            style={{
                                background: 'var(--accent)',
                                border: 'none',
                                borderRadius: 8,
                                padding: '0.4rem',
                                cursor: 'pointer',
                                color: '#111',
                            }}
                        >
                            <Minimize2 size={18} />
                        </button>
                    )}
                </div>

                {isOnline && cam.streamUrl ? (
                    <>
                        <img
                            key={`${cam.id}-${isFullView ? 'full' : 'grid'}-${isFullView ? streamVersion : 0}`}
                            src={streamSrc}
                            alt={cam.name}
                            loading={isFullView ? 'eager' : 'lazy'}
                            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                        />
                        <div
                            style={{
                                position: 'absolute',
                                bottom: 0,
                                left: 0,
                                right: 0,
                                background: 'rgba(0,0,0,0.65)',
                                backdropFilter: 'blur(6px)',
                                padding: '8px 12px',
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                            }}
                        >
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#ef4444', animation: 'pulse 1.2s infinite' }} />
                                <span style={{ fontSize: '0.75rem', color: '#ccc' }}>Recording</span>
                            </div>
                            <span style={{ fontSize: '0.75rem', color: '#aaa' }}>{time}</span>
                        </div>
                    </>
                ) : cam.status === 'loading' ? (
                    <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.3)', color: 'var(--muted)' }}>
                        Connecting...
                    </div>
                ) : (
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.3)', gap: 12 }}>
                        <WifiOff size={32} color="rgba(255,255,255,0.2)" />
                        <span style={{ color: 'var(--muted)', fontSize: '0.85rem' }}>Camera Offline</span>
                    </div>
                )}
            </div>
        );
    };

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                    <h1 style={{ fontSize: '1.3rem', fontWeight: 700, margin: 0 }}>Live Security Cameras</h1>
                    <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: 'var(--muted)' }}>
                        Real-time AI analysis across connected cameras
                    </p>
                </div>
                <div
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 7,
                        padding: '0.45rem 1rem',
                        borderRadius: 12,
                        background: onlineCount > 0 ? 'rgba(121,225,155,0.12)' : 'rgba(239,68,68,0.12)',
                        border: `1px solid ${onlineCount > 0 ? 'rgba(121,225,155,0.3)' : 'rgba(239,68,68,0.3)'}`,
                        color: onlineCount > 0 ? 'var(--accent)' : '#ef4444',
                        fontSize: '0.85rem',
                        fontWeight: 600,
                    }}
                >
                    {onlineCount > 0 ? <Wifi size={14} /> : <WifiOff size={14} />}
                    {onlineCount} / {cameras.length} Online
                </div>
            </div>

            {selectedCamera && (
                <div className="animate-fadein">
                    {renderCameraFeed(selectedCamera, true)}
                </div>
            )}

            {isSwitchingToFullView && (
                <div className="glass-card animate-fadein" style={{ padding: '1.2rem', color: 'var(--muted)' }}>
                    Opening AI feed...
                </div>
            )}

            {!selectedCamera && !isSwitchingToFullView && isLoading && cameras.length === 0 && (
                <div className="glass-card" style={{ padding: '1.2rem', color: 'var(--muted)' }}>
                    Scanning available cameras...
                </div>
            )}

            {!selectedCamera && !isSwitchingToFullView && !isLoading && cameras.length === 0 && (
                <div className="glass-card" style={{ padding: '1.2rem', color: 'var(--muted)' }}>
                    No active camera detected. Connect a camera and it will appear here automatically.
                </div>
            )}

            {!selectedCamera && !isSwitchingToFullView && (
                <div
                    style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
                        gap: 16,
                    }}
                    className="animate-fadein"
                >
                    {cameras.map((cam) => renderCameraFeed(cam, false))}
                </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(1,1fr)', gap: 16, marginTop: '0.5rem' }}>
                {features.map((f) => (
                    <div key={f.label} className="glass-card" style={{ display: 'flex', gap: 14, alignItems: 'flex-start', padding: '1.5rem' }}>
                        <div style={{ width: 40, height: 40, borderRadius: 12, background: `${f.color}22`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                            <Camera size={18} color={f.color} />
                        </div>
                        <div>
                            <p style={{ margin: 0, fontWeight: 600, fontSize: '0.88rem' }}>{f.label}</p>
                            <p style={{ margin: '4px 0 0', fontSize: '0.78rem', color: 'var(--muted)' }}>{f.desc}</p>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
