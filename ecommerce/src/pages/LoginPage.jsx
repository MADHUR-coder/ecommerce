import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import AuthLayout from './AuthLayout.jsx';
import { getApiErrorMessage, useLoginMutation } from '../services/api';

export default function LoginPage() {
    const [message, setMessage] = useState('');
    const navigate = useNavigate();
    const location = useLocation();
    const [login, { isLoading }] = useLoginMutation();

    async function handleSubmit(event) {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        setMessage('');
        try {
            await login({
                email: String(form.get('email')).trim(),
                password: String(form.get('password')),
                rememberMe: form.get('remember-me') === 'on'
            }).unwrap();
            navigate(location.state?.from?.pathname || '/', { replace: true });
        } catch (error) {
            setMessage(getApiErrorMessage(error));
        }
    }

    return (
        <AuthLayout>
            <h2>Welcome Back</h2>
            <p className="auth-subtitle">Sign in to your account to continue</p>
            <form onSubmit={handleSubmit}>
                <div className="form-group">
                    <label className="form-label" htmlFor="login-email">Email Address</label>
                    <input className="form-control" id="login-email" name="email" type="email" placeholder="you@example.com" required />
                </div>
                <div className="form-group">
                    <div className="auth-password-heading">
                        <label className="form-label" htmlFor="login-password">Password</label>
                        <span className="forgot-link">Forgot Password?</span>
                    </div>
                    <input className="form-control" id="login-password" name="password" type="password" placeholder="••••••••" required />
                </div>
                <div className="form-group checkbox-group">
                    <input id="remember-me" name="remember-me" type="checkbox" />
                    <label htmlFor="remember-me">Remember me for 30 days</label>
                </div>
                {message && <p className="auth-form-message" role="status">{message}</p>}
                <button className="btn btn-primary btn-block" type="submit" disabled={isLoading}>{isLoading ? 'Signing in…' : 'Sign In'}</button>
            </form>
            <div className="auth-footer">
                Don't have an account? <Link to="/register">Sign up</Link>
            </div>
        </AuthLayout>
    );
}
