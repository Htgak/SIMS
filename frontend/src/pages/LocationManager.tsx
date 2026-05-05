import { useState, useEffect } from 'react';
import { createLocation, getLocations } from '../services/api';
import { MapPin, Plus, Scan, AlertCircle, CheckCircle } from 'lucide-react';

interface Location { id: number; name: string; qr_code: string; type: string; }

export default function LocationManager() {
    const [locations, setLocations] = useState<Location[]>([]);
    const [loading, setLoading] = useState(true);
    const [mode, setMode] = useState<'scan' | 'manual'>('manual');
    const [formData, setFormData] = useState({ name: '', qr_code: '', type: 'STORAGE' });
    const [status, setStatus] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

    useEffect(() => { loadLocations(); }, []);

    const loadLocations = async () => {
        try {
            const data = await getLocations();
            setLocations(data);
        } catch { /* ignore */ } finally { setLoading(false); }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.name || !formData.qr_code) {
            setStatus({ type: 'error', msg: 'Name and QR Code are required' });
            return;
        }
        try {
            await createLocation(formData.name, formData.qr_code, formData.type);
            setStatus({ type: 'success', msg: `Location "${formData.name}" created successfully` });
            setFormData({ name: '', qr_code: '', type: 'STORAGE' });
            loadLocations();
        } catch (error: any) {
            setStatus({ type: 'error', msg: error.response?.data?.detail || 'Failed to create location' });
        }
    };

    if (loading) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh', color: 'var(--muted)' }}>Loading...</div>;

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18, maxWidth: 900, margin: '0 auto' }}>

            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                    <h1 style={{ fontSize: '1.3rem', fontWeight: 700, margin: 0 }}>Location Management</h1>
                    <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: 'var(--muted)' }}>Manage and map warehouse storage zones</p>
                </div>
                {locations.length > 0 && (
                    <button className="btn-ghost" onClick={() => setMode(mode === 'scan' ? 'manual' : 'scan')} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        {mode === 'scan' ? <Plus size={16} /> : <Scan size={16} />}
                        {mode === 'scan' ? 'Manual Entry' : 'Scan Mode'}
                    </button>
                )}
            </div>

            {status && (
                <div style={{
                    padding: '1rem 1.25rem', borderRadius: 12, display: 'flex', alignItems: 'center', gap: 12, fontSize: '0.9rem', fontWeight: 500,
                    background: status.type === 'success' ? 'rgba(121,225,155,0.15)' : 'rgba(239,68,68,0.15)',
                    color: status.type === 'success' ? 'var(--accent)' : '#ef4444',
                    border: `1px solid ${status.type === 'success' ? 'rgba(121,225,155,0.25)' : 'rgba(239,68,68,0.25)'}`,
                }}>
                    {status.type === 'success' ? <CheckCircle size={18} /> : <AlertCircle size={18} />}
                    {status.msg}
                </div>
            )}

            {/* Main Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(340px, 1fr) 2fr', gap: 20, alignItems: 'start' }}>

                {/* Left: Form */}
                <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: 20, padding: '1.5rem' }}>
                    <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8, color: 'var(--text)' }}>
                        {mode === 'scan' ? <Scan size={18} color="var(--accent)" /> : <Plus size={18} color="var(--accent)" />}
                        {mode === 'scan' ? 'Scan to Add' : 'Add New Location'}
                    </h3>

                    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                        <div>
                            <label style={{ fontSize: '0.75rem', color: 'var(--muted)', display: 'block', marginBottom: 5 }}>Location Name</label>
                            <input className="input" placeholder="e.g. Zone-A-R1" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} />
                        </div>
                        <div>
                            <label style={{ fontSize: '0.75rem', color: 'var(--muted)', display: 'block', marginBottom: 5 }}>{mode === 'scan' ? 'Scan QR Code' : 'QR Code'}</label>
                            <input autoFocus={mode === 'scan'} className="input" placeholder={mode === 'scan' ? 'Position scanner here...' : 'e.g. LOC-A-001'} value={formData.qr_code} onChange={e => setFormData({ ...formData, qr_code: e.target.value })} />
                        </div>
                        <div>
                            <label style={{ fontSize: '0.75rem', color: 'var(--muted)', display: 'block', marginBottom: 5 }}>Location Type</label>
                            <select className="input" value={formData.type} onChange={e => setFormData({ ...formData, type: e.target.value })}>
                                <option value="STORAGE">Storage</option>
                                <option value="DOCK">Dock</option>
                                <option value="PACKING">Packing</option>
                                <option value="STAGING">Staging</option>
                            </select>
                        </div>
                        <button type="submit" className="btn-accent" style={{ marginTop: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '0.8rem' }}>
                            <CheckCircle size={16} /> Create Location
                        </button>
                    </form>
                </div>

                {/* Right: List */}
                <div className="glass-card" style={{ padding: 0 }}>
                    <div style={{ padding: '1.5rem', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                        <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 600, color: 'var(--text)' }}>Existing Locations ({locations.length})</h3>
                    </div>

                    {locations.length === 0 ? (
                        <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--muted)' }}>
                            <MapPin size={40} style={{ margin: '0 auto 12px', opacity: 0.3 }} />
                            <p style={{ margin: 0 }}>No locations found. Add your first area.</p>
                        </div>
                    ) : (
                        <div style={{ maxHeight: 500, overflowY: 'auto' }}>
                            {locations.map(loc => (
                                <div key={loc.id} className="glass-card-hover" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1rem 1.5rem', borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                                        <div style={{ width: 40, height: 40, borderRadius: 12, background: 'rgba(121,225,155,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                            <MapPin size={18} color="var(--accent)" />
                                        </div>
                                        <div>
                                            <p style={{ margin: 0, fontWeight: 600, fontSize: '0.9rem' }}>{loc.name}</p>
                                            <code style={{ fontSize: '0.75rem', color: 'var(--muted)', background: 'var(--surface2)', padding: '1px 6px', borderRadius: 4, marginTop: 4, display: 'inline-block' }}>{loc.qr_code}</code>
                                        </div>
                                    </div>
                                    <span style={{ fontSize: '0.68rem', fontWeight: 700, padding: '4px 10px', borderRadius: 6, background: 'var(--surface2)', color: 'var(--muted)', textTransform: 'uppercase' }}>
                                        {loc.type}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

        </div>
    );
}
