import { useEffect, useState } from 'react';
import { theftService, TheftAlert } from '../services/theftService';
import { Shield, AlertTriangle, CheckCircle, XCircle, Clock, User, Filter } from 'lucide-react';

export default function TheftDetection() {
    const [alerts, setAlerts] = useState<TheftAlert[]>([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState<{ status?: string; threat_level?: string }>({});

    useEffect(() => {
        loadAlerts();
        const interval = setInterval(loadAlerts, 10000);
        return () => clearInterval(interval);
    }, [filter]);

    const loadAlerts = async () => {
        try {
            const data = await theftService.getAlerts(filter);
            setAlerts(data);
        } catch { /* ignore */ } finally { setLoading(false); }
    };

    const updateAlertStatus = async (id: number, status: string, notes?: string) => {
        try {
            await theftService.updateAlert(id, { status, notes });
            loadAlerts();
        } catch { /* ignore */ }
    };

    const getThreatStyle = (level: string) => {
        switch (level) {
            case 'high': return { bg: 'rgba(239,68,68,0.15)', color: '#ef4444' };
            case 'medium': return { bg: 'rgba(245,158,11,0.15)', color: '#f59e0b' };
            case 'low': return { bg: 'rgba(121,225,155,0.12)', color: '#79E19B' };
            default: return { bg: 'var(--surface2)', color: 'var(--muted)' };
        }
    };

    const getStatusStyle = (status: string) => {
        switch (status) {
            case 'confirmed': return { bg: 'rgba(239,68,68,0.15)', color: '#ef4444' };
            case 'reviewed': return { bg: 'rgba(59,130,246,0.15)', color: '#3b82f6' };
            case 'false_alarm': return { bg: 'rgba(121,225,155,0.12)', color: '#79E19B' };
            case 'pending': return { bg: 'rgba(245,158,11,0.15)', color: '#f59e0b' };
            default: return { bg: 'var(--surface2)', color: 'var(--muted)' };
        }
    };

    const stats = {
        total: alerts.length,
        high: alerts.filter(a => a.threat_level === 'high').length,
        medium: alerts.filter(a => a.threat_level === 'medium').length,
        pending: alerts.filter(a => a.status === 'pending').length,
    };

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {/* Header */}
            <div>
                <h1 style={{ fontSize: '1.3rem', fontWeight: 700, margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Shield color="#ef4444" size={24} /> Theft Detection
                </h1>
                <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: 'var(--muted)' }}>Monitor and manage theft alerts with video evidence</p>
            </div>

            {/* Stats Cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 14 }}>
                {[
                    { label: 'Total Alerts', value: stats.total, Icon: AlertTriangle, color: '#3b82f6' },
                    { label: 'High Threats', value: stats.high, Icon: AlertTriangle, color: '#ef4444' },
                    { label: 'Medium Threats', value: stats.medium, Icon: AlertTriangle, color: '#f59e0b' },
                    { label: 'Pending Review', value: stats.pending, Icon: Clock, color: '#f59e0b' },
                ].map(s => (
                    <div key={s.label} className="glass-card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1.5rem' }}>
                        <div>
                            <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--muted)' }}>{s.label}</p>
                            <p style={{ margin: '4px 0 0', fontSize: '1.8rem', fontWeight: 700, color: s.color }}>{s.value}</p>
                        </div>
                        <div style={{ width: 48, height: 48, borderRadius: 14, background: `${s.color}15`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <s.Icon size={24} color={s.color} />
                        </div>
                    </div>
                ))}
            </div>

            {/* Filters */}
            <div className="glass-card" style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '1rem 1.5rem' }}>
                <Filter size={18} color="var(--muted)" />
                <select
                    value={filter.threat_level || ''} onChange={e => setFilter({ ...filter, threat_level: e.target.value || undefined })}
                    style={{ background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 8, padding: '0.45rem 0.8rem', color: 'var(--text)', fontSize: '0.8rem', outline: 'none' }}
                >
                    <option value="">All Threat Levels</option>
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                </select>
                <select
                    value={filter.status || ''} onChange={e => setFilter({ ...filter, status: e.target.value || undefined })}
                    style={{ background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 8, padding: '0.45rem 0.8rem', color: 'var(--text)', fontSize: '0.8rem', outline: 'none' }}
                >
                    <option value="">All Statuses</option>
                    <option value="pending">Pending</option>
                    <option value="reviewed">Reviewed</option>
                    <option value="confirmed">Confirmed</option>
                    <option value="false_alarm">False Alarm</option>
                </select>
                <button onClick={loadAlerts} className="btn-ghost" style={{ marginLeft: 'auto' }}>Refresh Alerts</button>
            </div>

            {/* Alerts Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,1fr)', gap: 16 }}>
                {loading ? (
                    <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '3rem', color: 'var(--muted)' }}>Loading alerts...</div>
                ) : alerts.length === 0 ? (
                    <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '4rem', color: 'var(--muted)', background: 'var(--surface)', borderRadius: 16, border: '1px solid var(--border)' }}>
                        <Shield size={48} style={{ opacity: 0.3, margin: '0 auto 12px' }} />
                        No active alerts found. System is monitoring safely.
                    </div>
                ) : alerts.map(alert => {
                    const tStyle = getThreatStyle(alert.threat_level);
                    const sStyle = getStatusStyle(alert.status);
                    return (
                        <div key={alert.id} className="glass-card" style={{ display: 'flex', flexDirection: 'column', padding: '1.5rem' }}>

                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                                <div style={{ display: 'flex', gap: 8 }}>
                                    <span style={{ background: tStyle.bg, color: tStyle.color, padding: '3px 8px', borderRadius: 99, fontSize: '0.68rem', fontWeight: 700, textTransform: 'uppercase', border: `1px solid ${tStyle.color}44` }}>
                                        {alert.threat_level}
                                    </span>
                                    <span style={{ background: sStyle.bg, color: sStyle.color, padding: '3px 8px', borderRadius: 6, fontSize: '0.68rem', fontWeight: 600, textTransform: 'uppercase' }}>
                                        {alert.status.replace('_', ' ')}
                                    </span>
                                </div>
                                <span style={{ color: 'var(--muted)', fontSize: '0.75rem' }}>{new Date(alert.timestamp).toLocaleString()}</span>
                            </div>

                            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 14, fontSize: '0.82rem' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text)' }}><User size={14} color="var(--muted)" /> Track ID: <span style={{ fontFamily: 'monospace', fontWeight: 700 }}>{alert.track_id}</span></div>
                                <div><span style={{ color: 'var(--muted)' }}>Behavior:</span> <span style={{ fontWeight: 500 }}>{alert.behavior_type}</span></div>
                                {alert.description && <div style={{ color: 'var(--muted)', lineHeight: 1.4 }}>{alert.description}</div>}
                            </div>

                            {(() => {
                                const mediaPath = alert.video_path || alert.screenshot_path || null;
                                const mediaUrl = theftService.getEvidenceUrl(mediaPath);
                                if (!mediaPath || !mediaUrl) return null;

                                if (theftService.isImageEvidence(mediaPath)) {
                                    return (
                                        <div style={{ background: '#000', borderRadius: 8, overflow: 'hidden', marginBottom: 14 }}>
                                            <img
                                                src={mediaUrl}
                                                alt={`Theft evidence for track ${alert.track_id}`}
                                                style={{ width: '100%', maxHeight: 240, display: 'block', objectFit: 'cover' }}
                                            />
                                        </div>
                                    );
                                }

                                return (
                                    <div style={{ background: '#000', borderRadius: 8, overflow: 'hidden', marginBottom: 14 }}>
                                        <video src={mediaUrl} controls style={{ width: '100%', maxHeight: 240, display: 'block' }} />
                                    </div>
                                );
                            })()}

                            {alert.status === 'pending' && (
                                <div style={{ display: 'flex', gap: 8, marginTop: 'auto' }}>
                                    <button onClick={() => updateAlertStatus(alert.id, 'confirmed')} style={{ flex: 1, padding: '0.6rem', borderRadius: 10, border: 'none', background: '#ef4444', color: '#fff', fontSize: '0.85rem', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, transition: '0.2s' }}>
                                        <CheckCircle size={16} /> Confirm
                                    </button>
                                    <button onClick={() => updateAlertStatus(alert.id, 'false_alarm')} style={{ flex: 1, padding: '0.6rem', borderRadius: 10, border: 'none', background: '#79E19B', color: '#111', fontSize: '0.85rem', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, transition: '0.2s' }}>
                                        <XCircle size={16} /> False Alarm
                                    </button>
                                    <button onClick={() => updateAlertStatus(alert.id, 'reviewed')} style={{ padding: '0.6rem 1rem', borderRadius: 10, border: '1px solid rgba(255,255,255,0.1)', background: 'transparent', color: 'var(--text)', fontSize: '0.85rem', fontWeight: 600, cursor: 'pointer', transition: '0.2s' }}>
                                        Review
                                    </button>
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
