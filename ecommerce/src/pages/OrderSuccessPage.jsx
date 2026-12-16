import { Link, Navigate } from 'react-router-dom';
import { formatCurrency } from '../data/catalog';

export default function OrderSuccessPage() {
  const order = (() => { try { return JSON.parse(localStorage.getItem('aura_last_order') || 'null'); } catch { return null; } })();
  if (!order) return <Navigate to="/" replace />;
  return <main className="container" style={{ textAlign: 'center', maxWidth: 600, margin: '0 auto', padding: 'var(--spacing-xxl) 0' }}><div style={{ width: 80, height: 80, background: 'var(--success)', color: 'white', borderRadius: '50%', margin: '0 auto var(--spacing-lg)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 40 }}>✓</div><h1>Order Placed Successfully!</h1><p style={{ color: 'var(--muted)', marginBottom: 'var(--spacing-xl)' }}>Thank you for shopping with Aura, {order.customerName.split(' ')[0]}.</p><div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', padding: 'var(--spacing-lg)', textAlign: 'left', marginBottom: 'var(--spacing-xl)' }}><strong>Order Number:</strong> {order.orderId}<br /><strong>Order Total:</strong> {formatCurrency(order.total)}<h3>Items Ordered</h3>{order.items.map(item => <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between' }}><span>{item.quantity}x {item.name}</span><span>{formatCurrency(item.price * item.quantity)}</span></div>)}</div><Link to="/products" className="btn btn-primary">Continue Shopping</Link>{' '}<Link to="/" className="btn btn-outline">Back to Home</Link></main>;
}
