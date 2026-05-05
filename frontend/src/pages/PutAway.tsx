import { useState } from 'react';
import { Scan, ArrowRight, CheckCircle, AlertCircle, MapPin, Package } from 'lucide-react';
import api from '../services/api';

interface ProductDetails {
    product_id: number; name: string; barcode: string; category: string;
    image_url: string | null; size: string | null; weight_kg: number | null;
    current_stock: number;
    suggested_location: { location_id: number; name: string; qr_code: string; reason: string; } | null;
}

export default function PutAway() {
    const [step, setStep] = useState<1 | 2 | 3>(1);
    const [productBarcode, setProductBarcode] = useState('');
    const [productDetails, setProductDetails] = useState<ProductDetails | null>(null);
    const [locationQr, setLocationQr] = useState('');
    const [quantity, setQuantity] = useState(1);
    const [status, setStatus] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

    const handleScanProduct = async (e: React.FormEvent) => {
        e.preventDefault(); if (!productBarcode) return;
        try {
            const res = await api.get(`/wms/scan-product/${productBarcode}`);
            setProductDetails(res.data);
            if (res.data.suggested_location) setLocationQr(res.data.suggested_location.qr_code);
            setStep(2); setStatus(null);
        } catch (error: any) {
            setStatus({ type: 'error', msg: error.response?.data?.detail || "Product not found" });
        }
    };

    const handleConfirmLocation = (e: React.FormEvent) => { e.preventDefault(); if (locationQr) setStep(3); };

    const handleConfirmPutaway = async () => {
        if (!productDetails) return;
        try {
            const res = await api.post('/wms/putaway', { location_qr: locationQr, product_barcode: productDetails.barcode, quantity });
            setStatus({ type: 'success', msg: res.data.message });
            setProductBarcode(''); setProductDetails(null); setLocationQr(''); setQuantity(1); setStep(1);
        } catch (error: any) {
            setStatus({ type: 'error', msg: error.response?.data?.detail || "Put-away failed" });
        }
    };

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18, maxWidth: 800, margin: '0 auto' }}>

            {/* Header */}
            <div>
                <h1 style={{ fontSize: '1.3rem', fontWeight: 700, margin: 0 }}>Smart Put-Away</h1>
                <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: 'var(--muted)' }}>Intelligently route items to optimal storage locations</p>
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

            {/* Step 1 */}
            {step === 1 && (
                <div className="glass-card animate-fadein" style={{ display: 'flex', flexDirection: 'column', gap: 20, padding: '1.5rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                        <div style={{ width: 48, height: 48, borderRadius: 14, background: 'rgba(121,225,155,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <Scan size={22} color="var(--accent)" />
                        </div>
                        <div>
                            <h2 style={{ fontSize: '1.05rem', fontWeight: 700, margin: 0 }}>Scan Product</h2>
                            <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--muted)' }}>Scan the barcode on the item</p>
                        </div>
                    </div>
                    <form onSubmit={handleScanProduct} style={{ display: 'flex', gap: 12 }}>
                        <input autoFocus className="input" placeholder="e.g. PROD-123..." value={productBarcode} onChange={e => setProductBarcode(e.target.value)} style={{ padding: '0.8rem 1rem', fontSize: '1rem' }} />
                        <button type="submit" className="btn-accent" style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '0 1.5rem' }}>
                            <Scan size={16} /> Scan
                        </button>
                    </form>
                </div>
            )}

            {/* Step 2 */}
            {step === 2 && productDetails && (
                <div className="animate-fadein" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

                    <div className="glass-card" style={{ display: 'flex', gap: 20, padding: '1.5rem' }}>
                        <div style={{ width: 100, height: 100, borderRadius: 12, background: 'var(--surface2)', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', flexShrink: 0 }}>
                            {productDetails.image_url ? <img src={productDetails.image_url} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <Package size={32} color="var(--muted)" />}
                        </div>
                        <div style={{ flex: 1 }}>
                            <h2 style={{ fontSize: '1.2rem', fontWeight: 700, margin: '0 0 12px' }}>{productDetails.name}</h2>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px 16px', fontSize: '0.8rem' }}>
                                <div><span style={{ color: 'var(--muted)' }}>Barcode:</span> <code style={{ background: 'var(--surface2)', padding: '2px 6px', borderRadius: 4 }}>{productDetails.barcode}</code></div>
                                <div><span style={{ color: 'var(--muted)' }}>Category:</span> <span>{productDetails.category}</span></div>
                                {productDetails.size && <div><span style={{ color: 'var(--muted)' }}>Size:</span> <span>{productDetails.size}</span></div>}
                                <div><span style={{ color: 'var(--muted)' }}>In Stock:</span> <span style={{ fontWeight: 600 }}>{productDetails.current_stock} units</span></div>
                            </div>
                        </div>
                    </div>

                    <div className="glass-card" style={{ padding: '1.5rem', background: 'linear-gradient(to right, rgba(121,225,155,0.08), transparent)', borderLeft: '4px solid var(--accent)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                            <MapPin size={18} color="var(--accent)" />
                            <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: 'var(--accent)' }}>Suggested Location</h3>
                        </div>
                        {productDetails.suggested_location ? (
                            <div style={{ marginBottom: 16 }}>
                                <div style={{ fontSize: '1.8rem', fontWeight: 700, color: 'var(--text)' }}>{productDetails.suggested_location.name}</div>
                                <div style={{ fontSize: '0.82rem', color: 'var(--muted)', margin: '4px 0 8px' }}>{productDetails.suggested_location.reason}</div>
                                <code style={{ background: 'rgba(0,0,0,0.2)', padding: '2px 6px', borderRadius: 4, fontSize: '0.75rem', color: 'var(--muted)' }}>QR: {productDetails.suggested_location.qr_code}</code>
                            </div>
                        ) : <div style={{ color: 'var(--muted)', fontSize: '0.85rem', marginBottom: 16 }}>No location suggested - enter manually</div>}

                        <form onSubmit={handleConfirmLocation} style={{ display: 'flex', gap: 12 }}>
                            <input autoFocus className="input" placeholder="Scan location QR..." value={locationQr} onChange={e => setLocationQr(e.target.value)} />
                            <button type="submit" className="btn-accent" style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '0 1.25rem', whiteSpace: 'nowrap' }}>
                                Confirm <ArrowRight size={14} />
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {/* Step 3 */}
            {step === 3 && productDetails && (
                <div className="glass-card animate-fadein" style={{ display: 'flex', flexDirection: 'column', gap: 16, padding: '1.5rem' }}>
                    <h2 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0, color: 'var(--text)' }}>Confirm Put-Away</h2>

                    <div style={{ background: 'var(--surface2)', padding: '1rem', borderRadius: 10, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, fontSize: '0.85rem' }}>
                        <div><span style={{ color: 'var(--muted)', display: 'block', marginBottom: 4 }}>Product</span><span style={{ fontWeight: 600 }}>{productDetails.name}</span></div>
                        <div><span style={{ color: 'var(--muted)', display: 'block', marginBottom: 4 }}>Location QR</span><span style={{ fontWeight: 600 }}>{locationQr}</span></div>
                    </div>

                    <div>
                        <label style={{ fontSize: '0.8rem', color: 'var(--muted)', display: 'block', marginBottom: 8 }}>Quantity to Add</label>
                        <input autoFocus type="number" min={1} className="input" value={quantity} onChange={e => setQuantity(parseInt(e.target.value))} style={{ fontSize: '1.25rem', fontWeight: 700, padding: '0.75rem 1rem' }} />
                    </div>

                    <button onClick={handleConfirmPutaway} className="btn-accent" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '0.85rem', fontSize: '0.95rem' }}>
                        <CheckCircle size={18} /> Complete Put-Away
                    </button>
                </div>
            )}

            {step > 1 && (
                <button onClick={() => { setStep(1); setProductDetails(null); setLocationQr(''); setStatus(null); }} className="btn-ghost" style={{ alignSelf: 'flex-start', display: 'flex', gap: 6, alignItems: 'center' }}>
                    Start Over
                </button>
            )}

        </div>
    );
}
