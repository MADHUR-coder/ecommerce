import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { formatCurrency, getProducts } from '../data/catalog';
import ThemeToggle from '../components/ThemeToggle';

function readOrders() {
  try {
    const value = JSON.parse(localStorage.getItem('aura_orders') || '[]');
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

export default function AdminPage() {
  const { section = 'dashboard' } = useParams();
  const navigate = useNavigate();
  const [authenticated, setAuthenticated] = useState(null);
  const [email, setEmail] = useState('');
  const [products, setProducts] = useState(getProducts);
  const [orders, setOrders] = useState(readOrders);
  const [menuOpen, setMenuOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  useEffect(() => {
    let active = true;
    fetch('/api/admin/session', { credentials: 'same-origin' })
      .then(response => response.ok ? response.json() : Promise.reject(new Error('Session verification failed')))
      .then(session => {
        if (!active) return;
        setAuthenticated(Boolean(session.authenticated));
        setEmail(session.email || '');
      })
      .catch(() => active && setAuthenticated(false));
    return () => { active = false; };
  }, []);

  function saveProducts(next) {
    localStorage.setItem('aura_admin_products', JSON.stringify(next));
    setProducts(next);
  }

  async function logout() {
    await fetch('/api/admin/session', { method: 'DELETE', credentials: 'same-origin' });
    navigate('/admin/login', { replace: true });
  }

  const pending = orders.filter(order => !order.status || order.status === 'pending').length;
  const validSection = ['dashboard', 'products', 'inventory', 'orders', 'analytics'].includes(section) ? section : 'dashboard';

  if (authenticated === null) return <main className="admin-login-shell"><p>Checking admin session…</p></main>;
  if (!authenticated) return <Navigate to="/admin/login" replace />;

  function submitProduct(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const price = Number(form.get('price'));
    const oldPriceValue = String(form.get('oldPrice')).trim();
    const oldPrice = oldPriceValue ? Number(oldPriceValue) : null;
    const stock = Number(form.get('stock'));
    const product = {
      id: editing?.id || Math.max(0, ...products.map(item => Number(item.id) || 0)) + 1,
      name: String(form.get('name')).trim(),
      description: String(form.get('description')).trim(),
      category: String(form.get('category')).trim(),
      price,
      oldPrice,
      discount: oldPrice ? Math.round((1 - price / oldPrice) * 100) : 0,
      stock,
      image: String(form.get('image')).trim(),
      rating: editing?.rating || 0,
      reviews: editing?.reviews || 0
    };
    const next = editing?.id
      ? products.map(item => item.id === editing.id ? product : item)
      : [product, ...products];
    saveProducts(next);
    setEditing(null);
  }

  function deleteProduct(id) {
    if (window.confirm('Delete this product from the browser catalog?')) saveProducts(products.filter(item => item.id !== id));
  }

  function updateStock(id, stock) {
    saveProducts(products.map(item => item.id === id ? { ...item, stock: Number(stock) } : item));
  }

  function updateOrderStatus(orderId, status) {
    const next = orders.map(order => order.orderId === orderId ? { ...order, status } : order);
    localStorage.setItem('aura_orders', JSON.stringify(next));
    setOrders(next);
  }

  return (
    <div className={`admin-app${menuOpen ? ' mobile-nav-open' : ''}`} id="admin-app">
      <aside className="admin-sidebar" aria-label="Admin navigation">
        <Link className="admin-brand" to="/admin/dashboard"><span className="admin-brand-mark">A</span><span className="admin-brand-name">Aura<small>ADMIN</small></span></Link>
        <nav className="admin-nav">
          {[['dashboard', 'Dashboard'], ['products', 'Products'], ['inventory', 'Inventory'], ['orders', 'Orders'], ['analytics', 'Analytics']].map(([key, label]) => <Link key={key} className={`admin-nav-link${validSection === key ? ' active' : ''}`} to={`/admin/${key}`} aria-current={validSection === key ? 'page' : undefined}><span>{label}</span>{key === 'orders' && pending > 0 && <span className="admin-nav-count">{pending}</span>}</Link>)}
        </nav>
        <div className="admin-sidebar-footer"><Link className="admin-store-link" to="/">View storefront</Link><button className="admin-logout-button" type="button" onClick={logout}>Sign out</button><div className="admin-account"><strong>Administrator</strong><small>{email}</small></div></div>
      </aside>
      {menuOpen && <button className="admin-sidebar-scrim" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}
      <section className="admin-main">
        <header className="admin-topbar"><button className="admin-icon-button admin-menu-toggle" type="button" aria-label={menuOpen ? 'Close navigation' : 'Open navigation'} aria-expanded={menuOpen} onClick={() => setMenuOpen(open => !open)}>☰</button><div className="admin-breadcrumb"><span>Workspace</span><span>/</span><strong>{validSection[0].toUpperCase() + validSection.slice(1)}</strong></div><span className="admin-environment"><span />Demo data</span><ThemeToggle className="admin-theme-toggle" /></header>
        <main className="admin-content">
          {validSection === 'dashboard' && <Dashboard products={products} orders={orders} />}
          {validSection === 'products' && <ProductsAdmin products={products} onEdit={setEditing} onDelete={deleteProduct} />}
          {validSection === 'inventory' && <InventoryAdmin products={products} onUpdate={updateStock} />}
          {validSection === 'orders' && <OrdersAdmin orders={orders} onStatus={updateOrderStatus} />}
          {validSection === 'analytics' && <AnalyticsAdmin products={products} orders={orders} />}
        </main>
      </section>
      {editing !== null && <ProductModal editing={editing} onClose={() => setEditing(null)} onSubmit={submitProduct} />}
      {validSection === 'products' && <button className="admin-button admin-button-primary" type="button" style={{ position: 'fixed', right: 24, bottom: 24 }} onClick={() => setEditing({})}>+ Add product</button>}
    </div>
  );
}

function Dashboard({ products, orders }) {
  const customers = new Set(orders.map(order => order.email).filter(Boolean)).size;
  const pending = orders.filter(order => !order.status || order.status === 'pending').length;
  return <><div className="admin-page-heading"><div><p className="admin-eyebrow">OVERVIEW</p><h1>Dashboard</h1><p>Store activity at a glance.</p></div></div><div className="admin-notice">Demo mode. Products and orders are saved only in this browser.</div><div className="admin-stats-grid"><article className="admin-stat-card"><span>Total products</span><div className="admin-stat-value">{products.length}</div></article><article className="admin-stat-card"><span>Total orders</span><div className="admin-stat-value">{orders.length}</div></article><article className="admin-stat-card"><span>Pending orders</span><div className="admin-stat-value">{pending}</div></article><article className="admin-stat-card"><span>Customers</span><div className="admin-stat-value">{customers}</div></article></div><RecentOrders orders={orders} /></>;
}

function ProductsAdmin({ products, onEdit, onDelete }) {
  const [query, setQuery] = useState('');
  const shown = products.filter(product => `${product.name} ${product.category}`.toLowerCase().includes(query.toLowerCase()));
  return <><div className="admin-page-heading"><div><p className="admin-eyebrow">CATALOG</p><h1>Products</h1><p>Manage the browser-stored Aura catalog.</p></div></div><section className="admin-panel"><div className="admin-toolbar"><input className="admin-search" placeholder="Search products" value={query} onChange={event => setQuery(event.target.value)} /></div><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>PRODUCT</th><th>CATEGORY</th><th>PRICE</th><th>STOCK</th><th>ACTIONS</th></tr></thead><tbody>{shown.map(product => <tr key={product.id}><td><strong>{product.name}</strong></td><td>{product.category}</td><td>{formatCurrency(product.price)}</td><td>{product.stock}</td><td><button className="admin-row-button" type="button" onClick={() => onEdit(product)}>Edit</button>{' '}<button className="admin-row-button danger" type="button" onClick={() => onDelete(product.id)}>Delete</button></td></tr>)}</tbody></table></div></section></>;
}

function InventoryAdmin({ products, onUpdate }) {
  const [query, setQuery] = useState('');
  const shown = products.filter(product => `${product.name} ${product.category}`.toLowerCase().includes(query.toLowerCase()));
  return <><div className="admin-page-heading"><div><p className="admin-eyebrow">STOCK CONTROL</p><h1>Inventory</h1></div></div><section className="admin-panel"><div className="admin-toolbar"><input className="admin-search" placeholder="Search inventory" value={query} onChange={event => setQuery(event.target.value)} /></div><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>PRODUCT</th><th>QUANTITY</th><th>STATUS</th></tr></thead><tbody>{shown.map(product => <tr key={product.id}><td><strong>{product.name}</strong><br /><small>{product.category}</small></td><td><input className="admin-inline-input" type="number" min="0" defaultValue={product.stock} onBlur={event => onUpdate(product.id, event.target.value)} /></td><td><span className="admin-badge">{Number(product.stock) === 0 ? 'Out of stock' : Number(product.stock) <= 10 ? 'Low stock' : 'In stock'}</span></td></tr>)}</tbody></table></div></section></>;
}

function OrdersAdmin({ orders, onStatus }) {
  const [query, setQuery] = useState('');
  const shown = orders.filter(order => `${order.orderId} ${order.customerName} ${order.email}`.toLowerCase().includes(query.toLowerCase()));
  return <><div className="admin-page-heading"><div><p className="admin-eyebrow">FULFILMENT</p><h1>Orders</h1></div></div><section className="admin-panel"><div className="admin-toolbar"><input className="admin-search" placeholder="Search orders" value={query} onChange={event => setQuery(event.target.value)} /></div><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>ORDER</th><th>CUSTOMER</th><th>TOTAL</th><th>FULFILMENT</th></tr></thead><tbody>{shown.map(order => <tr key={order.orderId}><td><strong>{order.orderId}</strong></td><td>{order.customerName}<br /><small>{order.email}</small></td><td>{formatCurrency(order.total)}</td><td><select value={order.status || 'pending'} onChange={event => onStatus(order.orderId, event.target.value)}><option value="pending">Pending</option><option value="confirmed">Confirmed</option><option value="shipped">Shipped</option><option value="delivered">Delivered</option><option value="cancelled">Cancelled</option></select></td></tr>)}</tbody></table></div></section></>;
}

function AnalyticsAdmin({ products, orders }) {
  const quantities = useMemo(() => {
    const result = {};
    orders.forEach(order => (order.items || []).forEach(item => { result[item.name] = (result[item.name] || 0) + (Number(item.quantity) || 0); }));
    return Object.entries(result).sort((a, b) => b[1] - a[1]).slice(0, 5);
  }, [orders]);
  const low = products.filter(product => Number(product.stock) > 0 && Number(product.stock) <= 10).length;
  const out = products.filter(product => Number(product.stock) === 0).length;
  return <><div className="admin-page-heading"><div><p className="admin-eyebrow">STORE PERFORMANCE</p><h1>Analytics</h1></div></div><div className="admin-stats-grid"><article className="admin-stat-card"><span>Orders recorded</span><div className="admin-stat-value">{orders.length}</div></article><article className="admin-stat-card"><span>Low stock</span><div className="admin-stat-value">{low}</div></article><article className="admin-stat-card"><span>Out of stock</span><div className="admin-stat-value">{out}</div></article></div><section className="admin-panel"><div className="admin-panel-header"><h2>Best-selling products</h2></div><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>PRODUCT</th><th>UNITS</th></tr></thead><tbody>{quantities.map(([name, quantity]) => <tr key={name}><td>{name}</td><td>{quantity}</td></tr>)}</tbody></table></div></section></>;
}

function RecentOrders({ orders }) {
  return <section className="admin-panel" style={{ marginTop: 16 }}><div className="admin-panel-header"><h2>Recent orders</h2></div><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>ORDER</th><th>CUSTOMER</th><th>TOTAL</th><th>STATUS</th></tr></thead><tbody>{orders.slice(0, 5).map(order => <tr key={order.orderId}><td><strong>{order.orderId}</strong></td><td>{order.customerName}</td><td>{formatCurrency(order.total)}</td><td>{order.status || 'pending'}</td></tr>)}</tbody></table></div></section>;
}

function ProductModal({ editing, onClose, onSubmit }) {
  return <div className="admin-modal-backdrop"><section className="admin-modal" role="dialog" aria-modal="true"><div className="admin-modal-heading"><h2>{editing.id ? 'Edit product' : 'Add product'}</h2><button className="admin-icon-button" type="button" onClick={onClose}>×</button></div><form onSubmit={onSubmit}><div className="admin-field"><label>Product name<input name="name" defaultValue={editing.name || ''} required /></label></div><div className="admin-field"><label>Description<textarea name="description" rows="3" defaultValue={editing.description || ''} required /></label></div><div className="admin-form-grid"><div className="admin-field"><label>Price<input name="price" type="number" step="0.01" min="0.01" defaultValue={editing.price || ''} required /></label></div><div className="admin-field"><label>Category<input name="category" defaultValue={editing.category || ''} required /></label></div><div className="admin-field"><label>Stock<input name="stock" type="number" min="0" defaultValue={editing.stock ?? 0} required /></label></div><div className="admin-field"><label>Previous price<input name="oldPrice" type="number" step="0.01" min="0" defaultValue={editing.oldPrice || ''} /></label></div></div><div className="admin-field"><label>Image URL<input name="image" type="url" defaultValue={editing.image || ''} required /></label></div><div className="admin-modal-actions"><button className="admin-button admin-button-secondary" type="button" onClick={onClose}>Cancel</button><button className="admin-button admin-button-primary" type="submit">Save product</button></div></form></section></div>;
}
