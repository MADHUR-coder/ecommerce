import { Link, useLocation } from 'react-router-dom';
import { formatCurrency } from '../data/catalog';

function readUser() {
  try {
    return JSON.parse(localStorage.getItem('aura_user') || 'null');
  } catch {
    return null;
  }
}

function readOrders() {
  try {
    const orders = JSON.parse(localStorage.getItem('aura_orders') || '[]');
    return Array.isArray(orders) ? orders : [];
  } catch {
    return [];
  }
}

export default function AccountPage() {
  const user = readUser();
  const isOrdersPage = useLocation().pathname.endsWith('/orders');
  const orders = user?.email ? readOrders().filter(order => order.email?.toLowerCase() === user.email.toLowerCase()) : [];

  if (!user) {
    return <main className="container account-page"><h1>Sign in to your account</h1><p>Sign in to view your account details and orders.</p><Link className="btn btn-primary" to="/login">Sign in</Link></main>;
  }

  if (isOrdersPage) {
    return <main className="container account-page"><p className="eyebrow">YOUR ACCOUNT</p><h1>My Orders</h1>{orders.length ? <div className="account-orders">{orders.map(order => <article className="account-order" key={order.orderId}><div><strong>{order.orderId}</strong><span>{new Date(order.date).toLocaleDateString()}</span></div><div><span>{order.status || 'pending'}</span><strong>{formatCurrency(order.total)}</strong></div></article>)}</div> : <section className="account-empty"><h2>No orders yet</h2><p>Orders placed with this account will appear here.</p><Link className="btn btn-primary" to="/products">Browse products</Link></section>}</main>;
  }

  return <main className="container account-page"><p className="eyebrow">YOUR ACCOUNT</p><h1>My Account</h1><section className="account-profile"><div className="account-profile-avatar">{(user.username || user.name || user.email || '?').trim().charAt(0).toUpperCase()}</div><div><h2>{user.name || user.username || 'Aura customer'}</h2><p>{user.email}</p></div></section><Link className="btn btn-outline" to="/account/orders">View my orders</Link></main>;
}
