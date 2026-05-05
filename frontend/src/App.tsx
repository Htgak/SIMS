import { useState, useEffect } from 'react';
import { supabase } from './lib/supabase';
import Dashboard from './pages/Dashboard';
import PutAway from './pages/PutAway';
import LocationManager from './pages/LocationManager';
import InboundTracking from './pages/InboundTracking';
import InventoryCheck from './pages/InventoryCheck';
import LiveCamera from './pages/LiveCamera';
import TheftDetection from './pages/TheftDetection';
import ProductManager from './pages/ProductManager';
import Login from './pages/Login';
import IntroOverlay from './components/IntroOverlay';
import {
  Package, LayoutDashboard, MapPin, TruckIcon,
  ClipboardList, Video, Bell, Settings, Shield,
} from 'lucide-react';

type View = 'dashboard' | 'products' | 'putaway' | 'locations' | 'inbound' | 'inventory' | 'camera' | 'theft';

const navItems: { id: View; label: string; Icon: any; hasNotification?: boolean }[] = [
  { id: 'dashboard', label: 'Dashboard', Icon: LayoutDashboard },
  { id: 'products', label: 'Product Catalog', Icon: Package },
  { id: 'camera', label: 'Live Camera', Icon: Video },
  { id: 'inventory', label: 'Inventory Check', Icon: ClipboardList },
  { id: 'inbound', label: 'Inbound Tracking', Icon: TruckIcon },
  { id: 'locations', label: 'Locations', Icon: MapPin },
  { id: 'putaway', label: 'Put Away', Icon: Package },
  { id: 'theft', label: 'Theft Detection', Icon: Shield, hasNotification: true },
];

function App() {
  const [session, setSession] = useState<any>(null);
  const [view, setView] = useState<View>('dashboard');
  const [showIntro, setShowIntro] = useState(() => !localStorage.getItem('introSeen'));

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  // Modals state
  const [showNotifications, setShowNotifications] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  if (!session) {
    return <Login onLogin={(newSession) => setSession(newSession)} />;
  }

  const handleIntroClose = () => {
    setShowIntro(false);
    localStorage.setItem('introSeen', 'true');
  };

  return (
    <div style={{ display: 'flex', height: '100vh', background: 'var(--bg)', overflow: 'hidden' }}>
      {/* ── Sidebar ────────────────────────────────── */}
      <aside style={{
        width: 240,
        background: 'transparent',
        display: 'flex',
        flexDirection: 'column',
        padding: '1.75rem 0',
        flexShrink: 0,
        borderRight: '1px solid var(--border)',
      }}>
        {/* Logo Removed */}

        {/* Nav */}
        <nav style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6, padding: '0 1rem' }}>
          {navItems.map(({ id, label, Icon, hasNotification }) => {
            const active = view === id;
            return (
              <button
                key={id}
                onClick={() => setView(id)}
                style={{
                  display: 'flex', alignItems: 'center', gap: 12,
                  padding: '0.75rem 1rem',
                  borderRadius: 12,
                  border: 'none',
                  width: '100%',
                  textAlign: 'left',
                  cursor: 'pointer',
                  fontFamily: 'Figtree, sans-serif',
                  fontWeight: active ? 600 : 500,
                  fontSize: '0.9rem',
                  background: active ? 'transparent' : 'transparent',
                  color: active ? 'var(--accent)' : 'var(--muted)',
                  transition: 'all 0.15s ease',
                  position: 'relative'
                }}
                onMouseEnter={e => { if (!active) (e.currentTarget as HTMLButtonElement).style.color = 'var(--text)'; }}
                onMouseLeave={e => { if (!active) (e.currentTarget as HTMLButtonElement).style.color = 'var(--muted)'; }}
                title={label}
              >
                <div style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  opacity: active ? 1 : 0.7
                }}>
                  <Icon size={20} />
                </div>
                <span style={{ flex: 1 }}>{label}</span>
                {hasNotification && (
                  <div style={{
                    background: 'var(--accent)',
                    color: '#111',
                    fontSize: '0.7rem',
                    fontWeight: 800,
                    width: '18px',
                    height: '18px',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}>
                    2
                  </div>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom promo card Removed */}
      </aside>

      {/* ── Main Content ────────────────────────────── */}
      <main style={{ flex: 1, display: 'flex', flexDirection: 'column', background: 'var(--bg)', overflow: 'hidden' }}>
        {/* Top bar */}
        <header style={{
          padding: '1.25rem 2rem',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          background: 'transparent',
          flexShrink: 0,
        }}>
          {/* Search bar designed like the reference image */}
          <div style={{
            display: 'flex', alignItems: 'center', gap: 10,
            background: 'rgba(255, 255, 255, 0.03)',
            borderRadius: 16,
            padding: '0.55rem 1rem',
            border: '1px solid rgba(255, 255, 255, 0.06)',
            width: '100%', maxWidth: 320,
            transition: 'border-color 0.2s ease',
          }}>
            <svg width="18" height="18" fill="none" stroke="var(--muted)" strokeWidth="2" viewBox="0 0 24 24">
              <circle cx="11" cy="11" r="8" /><path d="M21 21l-4.35-4.35" />
            </svg>
            <input placeholder="Search..." style={{
              background: 'none', border: 'none', outline: 'none',
              color: 'var(--text)', fontSize: '0.9rem', width: '100%',
              fontFamily: 'Figtree, sans-serif'
            }} />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 16, position: 'relative' }}>
            {/* Notification */}
            <div style={{ position: 'relative' }}>
              <button
                onClick={() => { setShowNotifications(!showNotifications); setShowSettings(false); }}
                style={{
                  background: showNotifications ? 'rgba(255, 255, 255, 0.1)' : 'rgba(255, 255, 255, 0.03)',
                  border: '1px solid rgba(255, 255, 255, 0.06)',
                  borderRadius: '50%', padding: '0.55rem', cursor: 'pointer', color: 'var(--text)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', width: 40, height: 40,
                  transition: 'background 0.2s ease'
                }}
              >
                <Bell size={18} />
                <div style={{
                  position: 'absolute', top: 10, right: 10, width: 6, height: 6,
                  background: 'var(--accent)', borderRadius: '50%'
                }} />
              </button>

              {showNotifications && (
                <div className="glass-panel animate-fadein" style={{
                  position: 'absolute', top: 48, right: 0, width: 300, zIndex: 50,
                  boxShadow: '0 10px 40px rgba(0,0,0,0.5)', padding: '1rem'
                }}>
                  <h4 style={{ margin: '0 0 1rem 0', fontSize: '0.9rem', fontWeight: 600 }}>Recent Alerts</h4>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    <div style={{ fontSize: '0.8rem', color: 'var(--muted)', background: 'rgba(255,255,255,0.03)', padding: '0.75rem', borderRadius: 8 }}>
                      <strong style={{ color: '#EF4444' }}>Theft Detected</strong> in Zone C
                      <div style={{ fontSize: '0.7rem', marginTop: 4 }}>5 mins ago</div>
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--muted)', background: 'rgba(255,255,255,0.03)', padding: '0.75rem', borderRadius: 8 }}>
                      <strong style={{ color: '#F59E0B' }}>Low Stock</strong> on Product #A42
                      <div style={{ fontSize: '0.7rem', marginTop: 4 }}>15 mins ago</div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Settings */}
            <div style={{ position: 'relative' }}>
              <button
                onClick={() => { setShowSettings(!showSettings); setShowNotifications(false); }}
                style={{
                  background: showSettings ? 'rgba(255, 255, 255, 0.1)' : 'rgba(255, 255, 255, 0.03)',
                  border: '1px solid rgba(255, 255, 255, 0.06)',
                  borderRadius: '50%', padding: '0.55rem', cursor: 'pointer', color: 'var(--text)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', width: 40, height: 40,
                  transition: 'background 0.2s ease'
                }}
              >
                <Settings size={18} />
              </button>

              {showSettings && (
                <div className="glass-panel animate-fadein" style={{
                  position: 'absolute', top: 48, right: 0, width: 220, zIndex: 50,
                  boxShadow: '0 10px 40px rgba(0,0,0,0.5)', padding: '0.5rem'
                }}>
                  <div style={{ padding: '0.5rem', fontSize: '0.85rem', cursor: 'pointer', borderRadius: 8 }} className="hover:bg-white/5">Account Profile</div>
                  <div style={{ padding: '0.5rem', fontSize: '0.85rem', cursor: 'pointer', borderRadius: 8 }} className="hover:bg-white/5">System Preferences</div>
                  <div style={{ height: 1, background: 'rgba(255,255,255,0.1)', margin: '0.5rem 0' }} />
                  <div onClick={() => supabase.auth.signOut()} style={{ padding: '0.5rem', fontSize: '0.85rem', cursor: 'pointer', borderRadius: 8, color: '#EF4444' }} className="hover:bg-red-500/10">Log Out</div>
                </div>
              )}
            </div>
            {/* User Profile Removed */}
          </div>
        </header>

        {/* Page content */}
        <div style={{ flex: 1, overflowY: 'auto', overflowX: 'hidden', padding: '0 2rem 2rem 2rem', display: 'flex', flexDirection: 'column' }}>
          {view === 'dashboard' && <Dashboard />}
          {view === 'products' && <ProductManager />}
          {view === 'camera' && <LiveCamera />}
          {view === 'inventory' && <InventoryCheck />}
          {view === 'inbound' && <InboundTracking />}
          {view === 'locations' && <LocationManager />}
          {view === 'putaway' && <PutAway />}
          {view === 'theft' && <TheftDetection />}
        </div>
      </main>

      {showIntro && <IntroOverlay onClose={handleIntroClose} />}
    </div>
  );
}

export default App;

