import { useState, useEffect } from 'react';
import { getDetailedInventory, searchInventory, updateInventoryItem, getAllLocations, getAllCategories } from '../services/api';
import { Package, MapPin, RefreshCw, Search, X, Edit2, Save } from 'lucide-react';

interface InventoryItem {
    id: number; product_id: number; product_name: string; product_barcode: string;
    product_category: string; product_price: number; location_id: number;
    location_name: string; location_qr: string; quantity: number; batch_number: string | null;
}
interface Location { id: number; name: string; qr_code: string; }

const selectStyle: React.CSSProperties = {
    background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 9,
    padding: '0.5rem 0.8rem', color: 'var(--text)', fontSize: '0.85rem', outline: 'none', width: '100%',
};

export default function InventoryCheck() {
    const [items, setItems] = useState<InventoryItem[]>([]);
    const [filteredItems, setFilteredItems] = useState<InventoryItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [lastUpdate, setLastUpdate] = useState<Date>(new Date());
    const [searchTerm, setSearchTerm] = useState('');
    const [categoryFilter, setCategoryFilter] = useState('');
    const [locationFilter, setLocationFilter] = useState('');
    const [categories, setCategories] = useState<string[]>([]);
    const [locations, setLocations] = useState<Location[]>([]);
    const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
    const [showEditModal, setShowEditModal] = useState(false);
    const [editFormData, setEditFormData] = useState({ quantity: 0, location_id: 0, batch_number: '' });
    const [saveStatus, setSaveStatus] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

    useEffect(() => {
        loadInitialData();
        const interval = setInterval(loadInventory, 5000);
        return () => clearInterval(interval);
    }, []);

    useEffect(() => {
        const timer = setTimeout(performSearch, 500);
        return () => clearTimeout(timer);
    }, [searchTerm, categoryFilter, locationFilter]);

    const loadInitialData = async () => {
        try {
            const [inv, cats, locs] = await Promise.all([getDetailedInventory(), getAllCategories(), getAllLocations()]);
            setItems(inv); setFilteredItems(inv); setCategories(cats); setLocations(locs); setLastUpdate(new Date());
        } catch { /* ignore */ } finally { setLoading(false); }
    };

    const loadInventory = async () => {
        try {
            const data = await getDetailedInventory();
            setItems(data);
            if (!searchTerm && !categoryFilter && !locationFilter) setFilteredItems(data);
            setLastUpdate(new Date());
        } catch { /* ignore */ }
    };

    const performSearch = async () => {
        if (!searchTerm && !categoryFilter && !locationFilter) { setFilteredItems(items); return; }
        try {
            const results = await searchInventory({ name: searchTerm || undefined, category: categoryFilter || undefined, location: locationFilter || undefined });
            setFilteredItems(results);
        } catch { /* ignore */ }
    };

    const handleEdit = (item: InventoryItem) => {
        setEditingItem(item);
        setEditFormData({ quantity: item.quantity, location_id: item.location_id, batch_number: item.batch_number || '' });
        setShowEditModal(true); setSaveStatus(null);
    };

    const handleSaveEdit = async () => {
        if (!editingItem) return;
        try {
            await updateInventoryItem(editingItem.id, editFormData);
            setSaveStatus({ type: 'success', msg: 'Inventory updated successfully!' });
            await loadInventory();
            setTimeout(() => { setShowEditModal(false); setSaveStatus(null); }, 1000);
        } catch (error: any) {
            setSaveStatus({ type: 'error', msg: error.response?.data?.detail || 'Failed to update inventory' });
        }
    };

    const clearFilters = () => { setSearchTerm(''); setCategoryFilter(''); setLocationFilter(''); setFilteredItems(items); };

    const totalUnits = filteredItems.reduce((s, i) => s + i.quantity, 0);
    const uniqueProducts = new Set(filteredItems.map(i => i.product_id)).size;

    if (loading) return (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh', color: 'var(--muted)' }}>
            Loading inventory...
        </div>
    );

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>

            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                    <h1 style={{ fontSize: '1.3rem', fontWeight: 700, margin: 0 }}>Inventory Check</h1>
                    <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: 'var(--muted)' }}>Real-time stock levels across all locations</p>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--muted)', fontSize: '0.75rem' }}>
                    <RefreshCw size={12} />
                    Updated {lastUpdate.toLocaleTimeString()}
                </div>
            </div>

            {/* Stats */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 16 }}>
                {[
                    { label: 'Products Found', value: uniqueProducts, color: '#3b82f6' },
                    { label: 'Total Units', value: totalUnits, color: '#79E19B' },
                    { label: 'Inventory Items', value: filteredItems.length, color: '#f59e0b' },
                ].map(s => (
                    <div key={s.label} className="glass-card" style={{ padding: '1.5rem' }}>
                        <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--muted)' }}>{s.label}</p>
                        <p style={{ margin: '6px 0 0', fontSize: '1.8rem', fontWeight: 700, color: s.color }}>{s.value}</p>
                    </div>
                ))}
            </div>

            {/* Filters */}
            <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: 14, padding: '1.5rem' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: 12 }}>
                    <div style={{ position: 'relative' }}>
                        <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--muted)' }} />
                        <input
                            className="input"
                            style={{ paddingLeft: 32 }}
                            placeholder="Search by name or barcode..."
                            value={searchTerm}
                            onChange={e => setSearchTerm(e.target.value)}
                        />
                    </div>
                    <select style={selectStyle} value={categoryFilter} onChange={e => setCategoryFilter(e.target.value)}>
                        <option value="">All Categories</option>
                        {categories.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                    <select style={selectStyle} value={locationFilter} onChange={e => setLocationFilter(e.target.value)}>
                        <option value="">All Locations</option>
                        {locations.map(l => <option key={l.id} value={l.qr_code}>{l.name}</option>)}
                    </select>
                </div>
                {(searchTerm || categoryFilter || locationFilter) && (
                    <button onClick={clearFilters} style={{ background: 'none', border: 'none', color: 'var(--accent)', cursor: 'pointer', fontSize: '0.78rem', display: 'flex', alignItems: 'center', gap: 4, padding: 0 }}>
                        <X size={12} /> Clear all filters
                    </button>
                )}
            </div>

            {/* Table */}
            <div className="glass-card" style={{ padding: 0, overflow: 'hidden' }}>
                <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
                        <thead>
                            <tr style={{ borderBottom: '1px solid var(--border)', background: 'var(--surface2)' }}>
                                {['Product', 'Barcode', 'Category', 'Location', 'Qty', 'Batch', 'Action'].map(h => (
                                    <th key={h} style={{ padding: '10px 14px', textAlign: 'left', color: 'var(--muted)', fontWeight: 500, fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {filteredItems.length === 0 ? (
                                <tr><td colSpan={7} style={{ padding: '2rem', textAlign: 'center', color: 'var(--muted)' }}>No inventory items found</td></tr>
                            ) : filteredItems.map(item => (
                                <tr key={item.id} className="table-row-hover" style={{ borderBottom: '1px solid var(--border)' }}>
                                    <td style={{ padding: '10px 14px' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                                            <div style={{ width: 30, height: 30, borderRadius: 8, background: 'rgba(121,225,155,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                                <Package size={14} color="var(--accent)" />
                                            </div>
                                            <div>
                                                <p style={{ margin: 0, fontWeight: 600 }}>{item.product_name}</p>
                                                <p style={{ margin: 0, fontSize: '0.72rem', color: 'var(--muted)' }}>₹{item.product_price}</p>
                                            </div>
                                        </div>
                                    </td>
                                    <td style={{ padding: '10px 14px' }}>
                                        <code style={{ background: 'var(--surface2)', padding: '2px 7px', borderRadius: 5, fontSize: '0.72rem', color: 'var(--muted)' }}>
                                            {item.product_barcode || 'N/A'}
                                        </code>
                                    </td>
                                    <td style={{ padding: '10px 14px', color: 'var(--muted)' }}>{item.product_category}</td>
                                    <td style={{ padding: '10px 14px' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                                            <MapPin size={12} color="var(--muted)" />
                                            <span>{item.location_name}</span>
                                            <code style={{ background: 'var(--surface2)', padding: '1px 6px', borderRadius: 4, fontSize: '0.7rem', color: 'var(--muted)' }}>{item.location_qr}</code>
                                        </div>
                                    </td>
                                    <td style={{ padding: '10px 14px', fontWeight: 700, fontSize: '1rem', color: item.quantity > 10 ? 'var(--accent)' : item.quantity > 0 ? '#f59e0b' : '#ef4444' }}>{item.quantity}</td>
                                    <td style={{ padding: '10px 14px', color: 'var(--muted)', fontSize: '0.78rem' }}>{item.batch_number || 'N/A'}</td>
                                    <td style={{ padding: '10px 14px' }}>
                                        <button onClick={() => handleEdit(item)} style={{
                                            background: 'rgba(121,225,155,0.1)', border: '1px solid rgba(121,225,155,0.2)',
                                            color: 'var(--accent)', borderRadius: 7, padding: '0.3rem 0.7rem',
                                            cursor: 'pointer', fontSize: '0.75rem', display: 'inline-flex', alignItems: 'center', gap: 4,
                                        }}>
                                            <Edit2 size={11} /> Edit
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Edit Modal */}
            {showEditModal && editingItem && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 500, padding: '1rem' }}>
                    <div className="glass-card animate-fadein" style={{ maxWidth: 460, width: '100%', padding: '1.5rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
                            <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: 700 }}>Edit Inventory Item</h2>
                            <button onClick={() => setShowEditModal(false)} style={{ background: 'none', border: 'none', color: 'var(--muted)', cursor: 'pointer' }}><X size={18} /></button>
                        </div>
                        <div style={{ background: 'var(--surface2)', borderRadius: 10, padding: '0.875rem', marginBottom: 16 }}>
                            <p style={{ margin: 0, fontWeight: 600 }}>{editingItem.product_name}</p>
                            <p style={{ margin: '3px 0 0', fontSize: '0.75rem', color: 'var(--muted)' }}>Barcode: {editingItem.product_barcode} · {editingItem.product_category}</p>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 16 }}>
                            <div>
                                <label style={{ fontSize: '0.75rem', color: 'var(--muted)', display: 'block', marginBottom: 5 }}>Quantity</label>
                                <input type="number" className="input" value={editFormData.quantity} min={0}
                                    onChange={e => setEditFormData({ ...editFormData, quantity: parseInt(e.target.value) || 0 })} />
                            </div>
                            <div>
                                <label style={{ fontSize: '0.75rem', color: 'var(--muted)', display: 'block', marginBottom: 5 }}>Location</label>
                                <select style={selectStyle} value={editFormData.location_id}
                                    onChange={e => setEditFormData({ ...editFormData, location_id: parseInt(e.target.value) })}>
                                    {locations.map(l => <option key={l.id} value={l.id}>{l.name} ({l.qr_code})</option>)}
                                </select>
                            </div>
                            <div>
                                <label style={{ fontSize: '0.75rem', color: 'var(--muted)', display: 'block', marginBottom: 5 }}>Batch Number</label>
                                <input className="input" placeholder="Enter batch number" value={editFormData.batch_number}
                                    onChange={e => setEditFormData({ ...editFormData, batch_number: e.target.value })} />
                            </div>
                        </div>
                        {saveStatus && (
                            <div style={{
                                marginBottom: 12, padding: '0.6rem 0.875rem', borderRadius: 8, fontSize: '0.8rem',
                                background: saveStatus.type === 'success' ? 'rgba(121,225,155,0.12)' : 'rgba(239,68,68,0.12)',
                                color: saveStatus.type === 'success' ? 'var(--accent)' : '#ef4444',
                                border: `1px solid ${saveStatus.type === 'success' ? 'rgba(121,225,155,0.2)' : 'rgba(239,68,68,0.2)'}`,
                            }}>{saveStatus.msg}</div>
                        )}
                        <div style={{ display: 'flex', gap: 10 }}>
                            <button className="btn-ghost" style={{ flex: 1 }} onClick={() => setShowEditModal(false)}>Cancel</button>
                            <button className="btn-accent" style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }} onClick={handleSaveEdit}>
                                <Save size={14} /> Save Changes
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
