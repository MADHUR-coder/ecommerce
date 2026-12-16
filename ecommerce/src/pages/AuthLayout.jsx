export function createDemoUser(name, email) {
    const user = {
        email,
        name,
        token: `dummy-token-${Math.random().toString(36).slice(2)}`
    };

    localStorage.setItem('aura_user', JSON.stringify(user));
    window.dispatchEvent(new Event('aura:user-updated'));
}

import { Link } from 'react-router-dom';

export default function AuthLayout({ children }) {
    return (
        <div className="auth-container">
            <Link to="/" className="brand auth-brand">Aura.</Link>
            <div className="auth-card">{children}</div>
        </div>
    );
}
