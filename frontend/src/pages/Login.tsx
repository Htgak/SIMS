import { useState } from 'react';
import { Package, Lock, Mail, ArrowRight } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface LoginProps {
    onLogin: (session: any) => void;
}

export default function Login({ onLogin }: LoginProps) {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setIsLoading(true);

        try {
            const { data, error } = await supabase.auth.signInWithPassword({
                email,
                password,
            });

            if (error) {
                setError(error.message);
                setIsLoading(false);
            } else if (data.session) {
                onLogin(data.session);
            }
        } catch (err) {
            setError('An unexpected error occurred. Please try again.');
            setIsLoading(false);
        }
    };

    return (
        <div style={{
            display: 'flex',
            height: '100vh',
            width: '100vw',
            background: 'var(--bg)',
            alignItems: 'center',
            justifyContent: 'center',
            position: 'relative'
        }}>
            {/* Background Decorations */}
            <div style={{
                position: 'absolute',
                top: '20%', left: '15%', width: 300, height: 300,
                background: 'var(--accent)',
                opacity: 0.1, filter: 'blur(100px)', borderRadius: '50%'
            }} />
            <div style={{
                position: 'absolute',
                bottom: '20%', right: '15%', width: 400, height: 400,
                background: '#3b82f6',
                opacity: 0.08, filter: 'blur(100px)', borderRadius: '50%'
            }} />

            <div className="glass-card animate-fadein" style={{ width: '100%', maxWidth: 420, padding: '2.5rem', position: 'relative', zIndex: 10 }}>
                <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
                    <div style={{
                        width: 56, height: 56,
                        background: 'var(--accent)',
                        borderRadius: 16,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        margin: '0 auto 1rem',
                        boxShadow: '0 8px 32px rgba(121, 225, 155, 0.25)'
                    }}>
                        <Package size={28} color="#111" />
                    </div>
                    <h1 style={{ fontSize: '1.75rem', fontWeight: 700, margin: 0, color: 'var(--text)' }}>SIMS</h1>
                    <p style={{ margin: '8px 0 0', color: 'var(--muted)', fontSize: '0.9rem' }}>(Smart Inventory Management System)</p>
                </div>

                <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    <div>
                        <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 500, color: 'var(--muted)', marginBottom: 8 }}>Email Address</label>
                        <div style={{ position: 'relative' }}>
                            <Mail size={18} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--muted)' }} />
                            <input
                                type="email"
                                className="input"
                                style={{ paddingLeft: 42, paddingRight: 16, paddingTop: '0.75rem', paddingBottom: '0.75rem' }}
                                placeholder="Enter your email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                autoFocus
                                required
                            />
                        </div>
                    </div>

                    <div>
                        <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 500, color: 'var(--muted)', marginBottom: 8 }}>Password</label>
                        <div style={{ position: 'relative' }}>
                            <Lock size={18} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--muted)' }} />
                            <input
                                type="password"
                                className="input"
                                style={{ paddingLeft: 42, paddingRight: 16, paddingTop: '0.75rem', paddingBottom: '0.75rem' }}
                                placeholder="Enter password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                            />
                        </div>
                    </div>

                    {error && (
                        <div style={{
                            padding: '0.75rem', borderRadius: 8, fontSize: '0.8rem',
                            background: 'rgba(239,68,68,0.1)', color: '#ef4444',
                            border: '1px solid rgba(239,68,68,0.2)', textAlign: 'center'
                        }}>
                            {error}
                        </div>
                    )}

                    <button
                        type="submit"
                        className="btn-accent"
                        disabled={isLoading}
                        style={{
                            marginTop: '1rem',
                            padding: '0.9rem',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 8,
                            opacity: isLoading ? 0.7 : 1
                        }}
                    >
                        {isLoading ? 'Authenticating...' : 'Sign In'} {!isLoading && <ArrowRight size={18} />}
                    </button>
                </form>

                <div style={{ marginTop: '2rem', textAlign: 'center', fontSize: '0.75rem', color: 'var(--muted)' }}>
                    Protected by Secure Authentication
                </div>
            </div>
        </div>
    );
}
