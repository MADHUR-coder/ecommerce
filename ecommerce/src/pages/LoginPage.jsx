import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthLayout, { createDemoUser } from './AuthLayout.jsx';

export default function LoginPage() {
    const [message, setMessage] = useState('');
    const navigate = useNavigate();

    function handleSubmit(event) {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const email = String(form.get('email'));

        createDemoUser(email.split('@')[0], email);
        setMessage('Logged in successfully!');
        window.setTimeout(() => navigate('/'), 500);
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
                        <a href="#" className="forgot-link">Forgot Password?</a>
                    </div>
                    <input className="form-control" id="login-password" name="password" type="password" placeholder="••••••••" required />
                </div>
                <div className="form-group checkbox-group">
                    <input id="remember-me" name="remember-me" type="checkbox" />
                    <label htmlFor="remember-me">Remember me for 30 days</label>
                </div>
                {message && <p className="auth-form-message" role="status">{message}</p>}
                <button className="btn btn-primary btn-block" type="submit">Sign In</button>
            </form>
            <div className="auth-footer">
                Don't have an account? <Link to="/register">Sign up</Link>
            </div>
        </AuthLayout>
    );
}
