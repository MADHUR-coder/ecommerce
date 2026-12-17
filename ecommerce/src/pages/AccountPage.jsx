import { Link, useLocation } from 'react-router-dom';
import { formatCurrency } from '../data/catalog';
import { getApiErrorMessage, useGetMeQuery, useGetMyOrdersQuery } from '../services/api';

export default function AccountPage() {
  const { pathname } = useLocation();
  const isOrdersPage = pathname.endsWith('/orders');
  const { data: userData, isLoading: userLoading, error: userError } = useGetMeQuery();
  const { data: orderData, isLoading: ordersLoading, error: ordersError } = useGetMyOrdersQuery(
    { page: 1, limit: 50 },
    { skip: !isOrdersPage }
  );
  const user = userData?.user;
  const orders = orderData?.orders || [];

  if (userLoading) return <main className="container account-page loading-state">Loading your account…</main>;
  if (userError || !user) return <main className="container account-page error-state" role="alert"><h1>Could not load your account</h1><p>{getApiErrorMessage(userError)}</p><Link className="btn btn-primary" to="/login">Sign in again</Link></main>;

  if (isOrdersPage) {
    return <main className="container account-page"><p className="eyebrow">YOUR ACCOUNT</p><h1>My Orders</h1>{ordersLoading ? <p className="loading-state">Loading your orders…</p> : ordersError ? <div className="error-state" role="alert"><p>{getApiErrorMessage(ordersError)}</p></div> : orders.length ? <div className="account-orders">{orders.map(order => <Link className="account-order" to={`/order-success?order=${encodeURIComponent(order.orderId)}`} key={order.orderId}><div><strong>{order.orderId}</strong><span>{new Date(order.date).toLocaleDateString()}</span></div><div><span>{order.status || 'pending'}</span><strong>{formatCurrency(order.total)}</strong></div></Link>)}</div> : <section className="account-empty"><h2>No orders yet</h2><p>Orders placed with this account will appear here.</p><Link className="btn btn-primary" to="/products">Browse products</Link></section>}</main>;
  }

  const initial = (user.name || user.email || '?').trim().charAt(0).toUpperCase();
  return <main className="container account-page"><p className="eyebrow">YOUR ACCOUNT</p><h1>My Account</h1><section className="account-profile"><div className="account-profile-avatar">{initial}</div><div><h2>{user.name || 'Aura customer'}</h2><p>{user.email}</p><p>Customer account</p></div></section><Link className="btn btn-outline" to="/account/orders">View my orders</Link></main>;
}
