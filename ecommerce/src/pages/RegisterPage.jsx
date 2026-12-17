import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import AuthLayout from './AuthLayout.jsx';
import { getApiErrorMessage, useRegisterMutation } from '../services/api';

export default function RegisterPage() {
    const [passwordError, setPasswordError] = useState(false);
    const [message, setMessage] = useState('');
    const navigate = useNavigate();
    const location = useLocation();
    const [register, { isLoading }] = useRegisterMutation();

    async function handleSubmit(event) {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const name = String(form.get('name'));
        const email = String(form.get('email'));
        const password = String(form.get('password'));
        const confirmation = String(form.get('confirmation'));

        if (password !== confirmation) {
            setPasswordError(true);
            return;
        }

        setPasswordError(false);
        setMessage('');
        try {
            await register({ name: name.trim(), email: email.trim(), password }).unwrap();
            navigate(location.state?.from?.pathname || '/', { replace: true });
        } catch (error) {
            setMessage(getApiErrorMessage(error));
        }
    }

    return (
        <AuthLayout>
            <h2>Create an Account</h2>
            <p className="auth-subtitle">Join us to get the best shopping experience</p>
            <form onSubmit={handleSubmit}>
                <div className="form-group">
                    <label className="form-label" htmlFor="reg-name">Full Name</label>
                    <input className="form-control" id="reg-name" name="name" type="text" placeholder="John Doe" required />
                </div>
                <div className="form-group">
                    <label className="form-label" htmlFor="reg-email">Email Address</label>
                    <input className="form-control" id="reg-email" name="email" type="email" placeholder="you@example.com" required />
                </div>
                <div className="form-group">
                    <label className="form-label" htmlFor="reg-phone">Phone Number</label>
                    <input className="form-control" id="reg-phone" name="phone" type="tel" placeholder="+1 (555) 000-0000" required />
                </div>
                <div className="form-group">
                    <label className="form-label" htmlFor="reg-password">Password</label>
                    <input className="form-control" id="reg-password" name="password" type="password" placeholder="••••••••" required minLength={8} />
                    <small className="auth-help-text">Must be at least 8 characters.</small>
                </div>
                <div className="form-group">
                    <label className="form-label" htmlFor="reg-confirm">Confirm Password</label>
                    <input className="form-control" id="reg-confirm" name="confirmation" type="password" placeholder="••••••••" required minLength={8} />
                    {passwordError && <small className="auth-password-error" role="alert">Passwords do not match.</small>}
                </div>
                {message && <p className="auth-form-message" role="status">{message}</p>}
                <button className="btn btn-primary btn-block auth-register-submit" type="submit" disabled={isLoading}>{isLoading ? 'Creating account…' : 'Create Account'}</button>
            </form>
            <div className="auth-footer">
                Already have an account? <Link to="/login">Sign in</Link>
            </div>
        </AuthLayout>
    );
}
