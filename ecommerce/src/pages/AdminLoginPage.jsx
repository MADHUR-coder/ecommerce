import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ThemeToggle from '../components/ThemeToggle';

export default function AdminLoginPage() {
    const [error, setError] = useState('');
    const [passwordVisible, setPasswordVisible] = useState(false);
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    useEffect(() => {
        let active = true;

        async function checkSession() {
            try {
                const response = await fetch('/api/admin/session', { credentials: 'same-origin' });
                if (!response.ok) {
                    throw new Error('Could not verify your session. Please reload and try again.');
                }
                const session = await response.json();
                if (active && session.authenticated) {
                    navigate('/admin/dashboard', { replace: true });
                }
            } catch (requestError) {
                if (active) {
                    setError(requestError instanceof Error
                        ? requestError.message
                        : 'The admin service is unavailable. Start the project server and try again.');
                }
            }
        }

        checkSession();
        return () => {
            active = false;
        };
    }, []);

    async function handleSubmit(event) {
        event.preventDefault();
        setError('');

        const form = new FormData(event.currentTarget);
        const username = String(form.get('username')).trim();
        const password = String(form.get('password'));
        if (!username || !password) {
            setError('Enter your email or username and password.');
            return;
        }

        setLoading(true);
        try {
            const response = await fetch('/api/admin/login', {
                method: 'POST',
                credentials: 'same-origin',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password })
            });
            const result = await response.json();
            if (!response.ok) {
                throw new Error(result.error || 'Sign-in failed. Please try again.');
            }
            navigate('/admin/dashboard', { replace: true });
        } catch (requestError) {
            setError(requestError instanceof Error
                ? requestError.message
                : 'Could not reach the admin service. Please try again.');
            setLoading(false);
        }
    }

    return (
        <main className="admin-login-shell">
            <div className="admin-login-tools"><ThemeToggle className="admin-theme-toggle" /></div>
            <Link className="brand admin-login-brand" to="/">Aura<span>.</span></Link>
            <section className="admin-login-card" aria-labelledby="admin-login-title">
                <div className="admin-login-mark" aria-hidden="true">
                    <svg viewBox="0 0 24 24"><path d="M12 3 4 7v5c0 5 3.4 8 8 9 4.6-1 8-4 8-9V7l-8-4Z" /><path d="m9 12 2 2 4-4" /></svg>
                </div>
                <p className="admin-eyebrow">AURA ADMIN</p>
                <h1 id="admin-login-title">Sign in to your workspace</h1>
                <p className="admin-login-copy">Use your administrator credentials to manage the store.</p>
                <form onSubmit={handleSubmit} noValidate>
                    <div className="admin-field">
                        <label htmlFor="admin-username">Email or username</label>
                        <input id="admin-username" name="username" type="text" autoComplete="username" required maxLength={254} placeholder="you@example.com" />
                    </div>
                    <div className="admin-field">
                        <label htmlFor="admin-password">Password</label>
                        <div className="admin-password-control">
                            <input id="admin-password" name="password" type={passwordVisible ? 'text' : 'password'} autoComplete="current-password" required maxLength={1024} placeholder="Enter your password" />
                            <button type="button" aria-label={`${passwordVisible ? 'Hide' : 'Show'} password`} aria-pressed={passwordVisible} onClick={() => setPasswordVisible(!passwordVisible)}>
                                {passwordVisible ? 'Hide' : 'Show'}
                            </button>
                        </div>
                    </div>
                    {error && <p className="admin-form-message" role="alert">{error}</p>}
                    <button className="admin-button admin-button-primary admin-login-submit" type="submit" disabled={loading}>
                        <span>{loading ? 'Signing in…' : 'Sign in'}</span>
                        <span className="admin-spinner" aria-hidden="true" hidden={!loading}></span>
                    </button>
                </form>
                <p className="admin-login-security">Your session is protected by a server-side, HttpOnly cookie.</p>
                <Link className="admin-back-link" to="/">Back to Aura storefront</Link>
            </section>
        </main>
    );
}
