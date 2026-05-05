import { useState, useEffect } from 'react';
import { getProducts, createProduct, updateProduct, deleteProduct, getAllCategories } from '../services/api';
import { 
    Plus, Search, Edit2, Trash2, Package, 
    AlertCircle, X, Save
} from 'lucide-react';

interface Product {
    id: number;
    name: string;
    category: string;
    price: number;
    barcode?: string;
    supplier?: string;
    stock_level: number;
    min_stock_level: number;
}

export default function ProductManager() {
    const [products, setProducts] = useState<Product[]>([]);
    const [categories, setCategories] = useState<string[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingProduct, setEditingProduct] = useState<Product | null>(null);
    const [formData, setFormData] = useState({
        name: '',
        category: '',
        price: 0,
        barcode: '',
        supplier: '',
        stock_level: 0,
        min_stock_level: 10
    });

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            setLoading(true);
            const [prods, cats] = await Promise.all([getProducts(), getAllCategories()]);
            setProducts(prods);
            setCategories(cats);
        } catch (err) {
            console.error('Error loading products:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleOpenAdd = () => {
        setEditingProduct(null);
        setFormData({
            name: '',
            category: categories[0] || '',
            price: 0,
            barcode: '',
            supplier: '',
            stock_level: 0,
            min_stock_level: 10
        });
        setIsModalOpen(true);
    };

    const handleOpenEdit = (product: Product) => {
        setEditingProduct(product);
        setFormData({
            name: product.name,
            category: product.category,
            price: product.price,
            barcode: product.barcode || '',
            supplier: product.supplier || '',
            stock_level: product.stock_level,
            min_stock_level: product.min_stock_level
        });
        setIsModalOpen(true);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            if (editingProduct) {
                await updateProduct(editingProduct.id, formData);
            } else {
                await createProduct(formData);
            }
            setIsModalOpen(false);
            loadData();
        } catch (err) {
            alert('Error saving product');
        }
    };

    const handleDelete = async (id: number) => {
        if (window.confirm('Are you sure you want to delete this product?')) {
            try {
                await deleteProduct(id);
                loadData();
            } catch (err) {
                alert('Error deleting product');
            }
        }
    };

    const filteredProducts = products.filter(p => 
        p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.barcode?.includes(searchTerm)
    );

    if (loading) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh', color: 'var(--muted)' }}>Loading Product Catalog...</div>;

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {/* Header Section */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                <div>
                    <h1 style={{ fontSize: '1.5rem', fontWeight: 700, margin: 0, color: 'var(--text)' }}>Product Catalog</h1>
                    <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: 'var(--muted)' }}>Manage your master product list and inventory parameters</p>
                </div>
                <button 
                    onClick={handleOpenAdd}
                    className="button-primary" 
                    style={{ padding: '0.75rem 1.25rem', borderRadius: 12, display: 'flex', alignItems: 'center', gap: 8 }}
                >
                    <Plus size={18} /> Add New Product
                </button>
            </div>

            {/* Controls Section */}
            <div className="glass-card" style={{ padding: '1rem', display: 'flex', gap: 16, alignItems: 'center' }}>
                <div style={{ position: 'relative', flex: 1 }}>
                    <Search size={18} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--muted)' }} />
                    <input 
                        className="input" 
                        style={{ paddingLeft: 42, background: 'rgba(255,255,255,0.02)' }} 
                        placeholder="Search by name, category, or barcode..." 
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                    <div style={{ padding: '8px 12px', background: 'rgba(255,255,255,0.03)', borderRadius: 8, fontSize: '0.75rem', border: '1px solid var(--border)', color: 'var(--muted)' }}>
                        Total: <span style={{ color: 'var(--text)', fontWeight: 600 }}>{products.length}</span>
                    </div>
                </div>
            </div>

            {/* Grid/Table Layout */}
            <div className="glass-card" style={{ padding: 0, overflow: 'hidden' }}>
                <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                        <thead>
                            <tr style={{ borderBottom: '1px solid var(--border)', background: 'rgba(255,255,255,0.01)' }}>
                                <th style={{ padding: '1rem 1.5rem', fontSize: '0.8rem', color: 'var(--muted)', fontWeight: 600 }}>PRODUCT</th>
                                <th style={{ padding: '1rem 1.5rem', fontSize: '0.8rem', color: 'var(--muted)', fontWeight: 600 }}>CATEGORY</th>
                                <th style={{ padding: '1rem 1.5rem', fontSize: '0.8rem', color: 'var(--muted)', fontWeight: 600 }}>PRICE</th>
                                <th style={{ padding: '1rem 1.5rem', fontSize: '0.8rem', color: 'var(--muted)', fontWeight: 600 }}>STOCK STATUS</th>
                                <th style={{ padding: '1rem 1.5rem', fontSize: '0.8rem', color: 'var(--muted)', fontWeight: 600, textAlign: 'right' }}>ACTIONS</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredProducts.map(product => (
                                <tr key={product.id} style={{ borderBottom: '1px solid var(--border)', transition: 'background 0.2s' }} className="hover:bg-white/[0.02]">
                                    <td style={{ padding: '1rem 1.5rem' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                                            <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(121, 225, 155, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                                <Package size={20} color="var(--accent)" />
                                            </div>
                                            <div>
                                                <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{product.name}</div>
                                                <div style={{ fontSize: '0.7rem', color: 'var(--muted)', fontFamily: 'monospace' }}>{product.barcode || 'NO BARCODE'}</div>
                                            </div>
                                        </div>
                                    </td>
                                    <td style={{ padding: '1rem 1.5rem' }}>
                                        <span style={{ fontSize: '0.75rem', padding: '4px 10px', borderRadius: 6, background: 'rgba(255,255,255,0.05)', color: 'var(--text)' }}>
                                            {product.category}
                                        </span>
                                    </td>
                                    <td style={{ padding: '1rem 1.5rem', fontWeight: 600, color: 'var(--accent)' }}>
                                        ${product.price.toFixed(2)}
                                    </td>
                                    <td style={{ padding: '1rem 1.5rem' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                            <div style={{ 
                                                width: 8, height: 8, borderRadius: '50%',
                                                background: product.stock_level <= product.min_stock_level ? '#EF4444' : '#10B981'
                                            }} />
                                            <span style={{ fontSize: '0.85rem' }}>{product.stock_level} units</span>
                                            {product.stock_level <= product.min_stock_level && (
                                                <AlertCircle size={14} color="#EF4444" />
                                            )}
                                        </div>
                                    </td>
                                    <td style={{ padding: '1rem 1.5rem', textAlign: 'right' }}>
                                        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                                            <button 
                                                onClick={() => handleOpenEdit(product)}
                                                style={{ padding: 8, borderRadius: 8, border: 'none', background: 'rgba(255,255,255,0.05)', cursor: 'pointer', color: 'var(--muted)' }}
                                                className="hover:text-white"
                                            >
                                                <Edit2 size={16} />
                                            </button>
                                            <button 
                                                onClick={() => handleDelete(product.id)}
                                                style={{ padding: 8, borderRadius: 8, border: 'none', background: 'rgba(239, 68, 68, 0.1)', cursor: 'pointer', color: '#EF4444' }}
                                            >
                                                <Trash2 size={16} />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Add/Edit Modal */}
            {isModalOpen && (
                <div style={{
                    position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
                    background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(8px)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    zIndex: 100, padding: '2rem'
                }}>
                    <div className="glass-panel animate-scaleup" style={{ width: '100%', maxWidth: 500, padding: '2rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                            <h2 style={{ fontSize: '1.25rem', margin: 0 }}>{editingProduct ? 'Edit Product' : 'Add New Product'}</h2>
                            <button onClick={() => setIsModalOpen(false)} style={{ background: 'none', border: 'none', color: 'var(--muted)', cursor: 'pointer' }}>
                                <X size={24} />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                            <div>
                                <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--muted)', marginBottom: 8 }}>Product Name</label>
                                <input 
                                    className="input" 
                                    required 
                                    placeholder="e.g. Smart Watch Series 5"
                                    value={formData.name}
                                    onChange={e => setFormData({...formData, name: e.target.value})}
                                />
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                                <div>
                                    <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--muted)', marginBottom: 8 }}>Category</label>
                                    <select 
                                        className="input"
                                        style={{ appearance: 'none' }}
                                        value={formData.category}
                                        onChange={e => setFormData({...formData, category: e.target.value})}
                                    >
                                        <option value="">Select Category</option>
                                        {categories.map(c => <option key={c} value={c}>{c}</option>)}
                                        <option value="New Category">+ Create New</option>
                                    </select>
                                </div>
                                <div>
                                    <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--muted)', marginBottom: 8 }}>Price ($)</label>
                                    <input 
                                        type="number" 
                                        step="0.01"
                                        className="input" 
                                        required
                                        value={formData.price}
                                        onChange={e => setFormData({...formData, price: parseFloat(e.target.value)})}
                                    />
                                </div>
                            </div>

                            <div>
                                <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--muted)', marginBottom: 8 }}>Barcode / SKU</label>
                                <input 
                                    className="input" 
                                    placeholder="Enter physical barcode string"
                                    value={formData.barcode}
                                    onChange={e => setFormData({...formData, barcode: e.target.value})}
                                />
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                                <div>
                                    <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--muted)', marginBottom: 8 }}>Initial Stock</label>
                                    <input 
                                        type="number" 
                                        className="input"
                                        value={formData.stock_level}
                                        onChange={e => setFormData({...formData, stock_level: parseInt(e.target.value)})}
                                    />
                                </div>
                                <div>
                                    <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--muted)', marginBottom: 8 }}>Low Stock Alert Threshold</label>
                                    <input 
                                        type="number" 
                                        className="input"
                                        value={formData.min_stock_level}
                                        onChange={e => setFormData({...formData, min_stock_level: parseInt(e.target.value)})}
                                    />
                                </div>
                            </div>

                            <div style={{ display: 'flex', gap: 12, marginTop: '1rem' }}>
                                <button type="button" onClick={() => setIsModalOpen(false)} style={{ flex: 1, padding: '0.85rem', borderRadius: 12, border: '1px solid var(--border)', background: 'none', color: 'var(--text)', cursor: 'pointer' }}>
                                    Cancel
                                </button>
                                <button type="submit" className="button-primary" style={{ flex: 2, padding: '0.85rem', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                                    <Save size={18} /> {editingProduct ? 'Update Changes' : 'Save Product'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
