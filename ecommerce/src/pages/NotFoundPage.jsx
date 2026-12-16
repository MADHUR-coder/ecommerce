import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <main className="container" style={{ minHeight: '60vh', display: 'grid', placeItems: 'center', textAlign: 'center' }}>
      <section><h1>404</h1><p>That Aura page could not be found.</p><Link className="btn btn-primary" to="/">Return to Store</Link></section>
    </main>
  );
}
