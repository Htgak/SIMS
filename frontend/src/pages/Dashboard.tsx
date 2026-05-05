import { useEffect, useState } from 'react';
import { 
    Package, AlertTriangle, TrendingUp, Activity, 
    ChevronRight, ShoppingCart, ArrowUpRight, CheckCircle2
} from 'lucide-react';
import { getDashboardStats } from '../services/api';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface DashboardData {
    summary: {
        total_products: number;
        total_stock: number;
        low_stock_alerts: number;
        system_status: string;
    };
    top_selling: { name: string; total_sold: number }[];
    forecast: { date: string; value: number }[];
    recommendations: {
        product_id: number;
        name: string;
        current_stock: number;
        predicted_demand_7d: number;
        recommended_restock: number;
        priority: string;
    }[];
    activity: { label: string; time: string; color: string }[];
}

export default function Dashboard() {
    const [data, setData] = useState<DashboardData | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadData();
        const interval = setInterval(loadData, 30000); // Refresh every 30s
        return () => clearInterval(interval);
    }, []);

    const loadData = async () => {
        try {
            const stats = await getDashboardStats();
            setData(stats);
        } catch (err) {
            console.error('Error loading dashboard stats:', err);
        } finally {
            setLoading(false);
        }
    };

    if (loading || !data) {
        return (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh', color: 'var(--muted)' }}>
                <div style={{ textAlign: 'center' }}>
                    <Activity className="animate-pulse" size={48} style={{ marginBottom: 16, color: 'var(--accent)' }} />
                    <p>Synchronizing Real-time ML Intelligence...</p>
                </div>
            </div>
        );
    }

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>

            {/* ── Page Header ── */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                <div>
                    <h1 style={{ fontSize: '1.5rem', fontWeight: 700, margin: 0, color: 'var(--text)' }}>Intelligence Dashboard</h1>
                    <p style={{ color: 'var(--muted)', fontSize: '0.85rem', margin: '4px 0 0' }}>AI-driven inventory forecasting & movement tracking</p>
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: '0.75rem', color: 'var(--muted)' }}>
                    <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#79E19B', boxShadow: '0 0 8px #79E19B' }} />
                    Live ML Engine Active
                </div>
            </div>

            {/* ── Stat Cards ── */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 16 }}>
                {[
                    { title: 'Total Products', value: data.summary.total_products, Icon: Package, accent: '#3b82f6' },
                    { title: 'Total Stock Units', value: data.summary.total_stock, Icon: TrendingUp, accent: '#79E19B' },
                    { title: 'Restock Alerts', value: data.summary.low_stock_alerts, Icon: AlertTriangle, accent: '#f59e0b' },
                    { title: 'AI Status', value: data.summary.system_status, Icon: Activity, accent: '#79E19B' },
                ].map(({ title, value, Icon, accent }) => (
                    <div key={title} className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: 14, padding: '1.5rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <span style={{ fontSize: '0.8rem', color: 'var(--muted)', fontWeight: 500 }}>{title}</span>
                            <div style={{
                                width: 36, height: 36, borderRadius: 12,
                                background: `${accent}22`,
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                            }}>
                                <Icon size={18} color={accent} />
                            </div>
                        </div>
                        <span style={{ fontSize: '1.75rem', fontWeight: 700, letterSpacing: '-0.5px' }}>{value}</span>
                    </div>
                ))}
            </div>

            {/* ── Body: Chart + Activity ── */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: 16 }}>

                {/* ── Forecast Chart ── */}
                <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: 16, padding: '1.5rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                            <h3 style={{ margin: 0, fontWeight: 600, fontSize: '1rem', color: 'var(--text)' }}>ML Demand Forecast</h3>
                            <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--muted)', marginTop: 4 }}>7-Day XGBoost predictive projection</p>
                        </div>
                        <span className="badge-accent" style={{ background: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6', border: '1px solid rgba(59, 130, 246, 0.2)' }}>AI Predicted</span>
                    </div>
                    <div style={{ height: 220 }}>
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={data.forecast} margin={{ top: 5, right: 0, left: -20, bottom: 0 }}>
                                <defs>
                                    <linearGradient id="gAccent" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="var(--accent)" stopOpacity={0.25} />
                                        <stop offset="95%" stopColor="var(--accent)" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                                <XAxis dataKey="date" tick={{ fill: 'var(--muted)', fontSize: 11 }} axisLine={false} tickLine={false} dy={10} />
                                <YAxis tick={{ fill: 'var(--muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                                <Tooltip
                                    contentStyle={{ background: '#222', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10, fontSize: 12, color: '#fff' }}
                                    itemStyle={{ color: 'var(--accent)', fontWeight: 600 }}
                                    labelStyle={{ color: 'var(--muted)' }}
                                />
                                <Area type="monotone" dataKey="value" stroke="var(--accent)" strokeWidth={3} fill="url(#gAccent)" dot={{ fill: 'var(--accent)', strokeWidth: 2, r: 4, stroke: '#222' }} activeDot={{ r: 6, strokeWidth: 0 }} />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* ── Live Movement Logs ── */}
                <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: 16, padding: '1.5rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <h3 style={{ margin: 0, fontWeight: 600, fontSize: '1rem', color: 'var(--text)' }}>Live Movement</h3>
                        <button style={{ background: 'none', border: 'none', color: 'var(--accent)', fontSize: '0.8rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 2, fontWeight: 500 }}>
                            Logs <ChevronRight size={14} />
                        </button>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginTop: 8 }}>
                        {data.activity.length > 0 ? data.activity.map((item, i) => (
                            <div key={i} style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                                <div style={{ width: 8, height: 8, borderRadius: '50%', background: item.color, marginTop: 5, flexShrink: 0, boxShadow: `0 0 10px ${item.color}88` }} />
                                <div style={{ flex: 1 }}>
                                    <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text)', lineHeight: 1.4, fontWeight: 500 }}>{item.label}</p>
                                    <p style={{ margin: 0, fontSize: '0.7rem', color: 'var(--muted)', marginTop: 2 }}>{item.time}</p>
                                </div>
                            </div>
                        )) : (
                            <div style={{ textAlign: 'center', padding: '2rem 0', color: 'var(--muted)', fontSize: '0.8rem' }}>No recent activity</div>
                        )}
                    </div>
                </div>
            </div>

            {/* ── Bottom Section: Top Selling + Smart Recommendations ── */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                
                {/* 🏆 Top Selling Products */}
                <div className="glass-card" style={{ padding: '1.5rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
                        <div style={{ width: 32, height: 32, borderRadius: 8, background: 'rgba(121, 225, 155, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <TrendingUp size={16} color="var(--accent)" />
                        </div>
                        <h3 style={{ margin: 0, fontWeight: 600, fontSize: '1rem' }}>Most Selling Products</h3>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                        {data.top_selling.length > 0 ? data.top_selling.map((p, i) => (
                            <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', background: 'rgba(255,255,255,0.02)', borderRadius: 12, border: '1px solid var(--border)' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                                    <span style={{ fontSize: '0.8rem', color: 'var(--muted)', fontWeight: 700, width: 20 }}>#{i + 1}</span>
                                    <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>{p.name}</span>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 4, color: 'var(--accent)', fontWeight: 700 }}>
                                    {p.total_sold} Sold <ArrowUpRight size={14} />
                                </div>
                            </div>
                        )) : (
                            <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--muted)', fontSize: '0.85rem' }}>Insufficient data for sales analytics</div>
                        )}
                    </div>
                </div>

                {/* 💡 Smart Restock Recommendations */}
                <div className="glass-card" style={{ padding: '1.5rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
                        <div style={{ width: 32, height: 32, borderRadius: 8, background: 'rgba(59, 130, 246, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <ShoppingCart size={16} color="#3b82f6" />
                        </div>
                        <h3 style={{ margin: 0, fontWeight: 600, fontSize: '1rem' }}>Smart Restock Suggestions</h3>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                        {data.recommendations.length > 0 ? data.recommendations.map((rec, i) => (
                            <div key={i} style={{ padding: '12px', background: 'rgba(255,255,255,0.02)', borderRadius: 12, border: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <div>
                                    <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>{rec.name}</div>
                                    <div style={{ fontSize: '0.7rem', color: 'var(--muted)', marginTop: 2 }}>
                                        Current: {rec.current_stock} | Predicted Demand: {rec.predicted_demand_7d}
                                    </div>
                                </div>
                                <div style={{ textAlign: 'right' }}>
                                    <div style={{ fontSize: '0.7rem', fontWeight: 700, color: rec.priority === 'High' ? '#ef4444' : '#f59e0b', textTransform: 'uppercase' }}>
                                        {rec.priority} Priority
                                    </div>
                                    <button className="button-primary" style={{ padding: '4px 8px', fontSize: '0.7rem', borderRadius: 6, marginTop: 4 }}>
                                        Order {rec.recommended_restock}+
                                    </button>
                                </div>
                            </div>
                        )) : (
                            <div style={{ padding: '2.5rem', textAlign: 'center', color: 'var(--muted)' }}>
                                <CheckCircle2 size={32} style={{ margin: '0 auto 12px', opacity: 0.5 }} />
                                <p style={{ fontSize: '0.85rem', margin: 0 }}>Stock levels optimized. No urgent reorders.</p>
                            </div>
                        )}
                    </div>
                </div>

            </div>
        </div>
    );
}
