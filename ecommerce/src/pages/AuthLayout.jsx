import { Link } from 'react-router-dom';

export default function AuthLayout({ children }) {
    return (
        <div className="auth-container">
            <Link to="/" className="brand auth-brand">Aura.</Link>
            <div className="auth-card">{children}</div>
        </div>
    );
}
