import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ThemeToggle from '../components/ThemeToggle';
import {
    getApiErrorMessage,
    useGetLegacyAdminSessionQuery,
    useGetMeQuery,
    useLegacyAdminLoginMutation,
    useLoginMutation,
    useLogoutMutation
} from '../services/api';

export default function AdminLoginPage() {
    const [error, setError] = useState('');
    const [passwordVisible, setPasswordVisible] = useState(false);
    const navigate = useNavigate();
    const { data: userData, isLoading: checkingUser } = useGetMeQuery();
    const { data: legacySession, isLoading: checkingLegacy } = useGetLegacyAdminSessionQuery();
    const [login, { isLoading: loginLoading }] = useLoginMutation();
    const [legacyLogin, { isLoading: legacyLoginLoading }] = useLegacyAdminLoginMutation();
    const [logout] = useLogoutMutation();

    useEffect(() => {
        if (userData?.user?.role === 'admin' || legacySession?.authenticated) {
            navigate('/admin/dashboard', { replace: true });
        }
    }, [userData, legacySession, navigate]);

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

        setError('');
        try {
            try {
                const result = await login({ email: username, password }).unwrap();
                if (result.user?.role !== 'admin') {
                    await logout().unwrap();
                    throw new Error('This account does not have administrator access.');
                }
            } catch (authError) {
                if (authError instanceof Error && !authError.data) throw authError;
                await legacyLogin({ username, password }).unwrap();
            }
            navigate('/admin/dashboard', { replace: true });
        } catch (requestError) {
            setError(getApiErrorMessage(requestError));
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
                    <button className="admin-button admin-button-primary admin-login-submit" type="submit" disabled={checkingUser || checkingLegacy || loginLoading || legacyLoginLoading}>
                        <span>{loginLoading || legacyLoginLoading ? 'Signing in…' : checkingUser || checkingLegacy ? 'Checking session…' : 'Sign in'}</span>
                        <span className="admin-spinner" aria-hidden="true" hidden={!(loginLoading || legacyLoginLoading || checkingUser || checkingLegacy)}></span>
                    </button>
                </form>
                <p className="admin-login-security">Your session is protected by a server-side, HttpOnly cookie.</p>
                <Link className="admin-back-link" to="/">Back to Aura storefront</Link>
            </section>
        </main>
    );
}
