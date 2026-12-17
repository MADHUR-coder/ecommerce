import { Link, Navigate, useLocation, useSearchParams } from 'react-router-dom';
import { formatCurrency } from '../data/catalog';
import { getApiErrorMessage, useGetOrderQuery } from '../services/api';

export default function OrderSuccessPage() {
  const [params] = useSearchParams();
  const location = useLocation();
  const orderId = params.get('order');
  const { data: order, isLoading, error } = useGetOrderQuery(orderId, { skip: !orderId });

  if (!orderId) return <Navigate to="/account/orders" replace />;
  if (isLoading) return <main className="container loading-state">Loading your order…</main>;
  if (error || !order) return <main className="container error-state" role="alert"><h1>Could not load your order</h1><p>{getApiErrorMessage(error)}</p><Link className="btn btn-primary" to="/account/orders">View my orders</Link></main>;

  const customerName = order.shippingAddress?.recipientName || order.customerName || 'customer';
  return <main className="container" style={{ textAlign: 'center', maxWidth: 600, margin: '0 auto', padding: 'var(--spacing-xxl) 0' }}><div style={{ width: 80, height: 80, background: 'var(--success)', color: 'white', borderRadius: '50%', margin: '0 auto var(--spacing-lg)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 40 }}>✓</div><h1>{location.state?.justPlaced ? 'Order Placed Successfully!' : 'Order Details'}</h1><p style={{ color: 'var(--muted)', marginBottom: 'var(--spacing-xl)' }}>{location.state?.justPlaced ? `Thank you for shopping with Aura, ${customerName.split(' ')[0]}.` : `Order for ${customerName}.`}</p><div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', padding: 'var(--spacing-lg)', textAlign: 'left', marginBottom: 'var(--spacing-xl)' }}><strong>Order Number:</strong> {order.orderId}<br /><strong>Order Total:</strong> {formatCurrency(order.total)}<br /><strong>Payment status:</strong> {order.paymentStatus} (demo)<h3>Items Ordered</h3>{order.items.map((item, index) => <div key={`${item.id}-${index}`} style={{ display: 'flex', justifyContent: 'space-between' }}><span>{item.quantity}x {item.name}</span><span>{formatCurrency(item.price * item.quantity)}</span></div>)}</div><Link to="/account/orders" className="btn btn-primary">View my orders</Link>{' '}<Link to="/products" className="btn btn-outline">Continue Shopping</Link></main>;
}
