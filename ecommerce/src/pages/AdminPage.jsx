import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { formatCurrency } from '../data/catalog';
import ThemeToggle from '../components/ThemeToggle';
import { getApiErrorMessage, useDeleteProductMutation, useGetLegacyAdminSessionQuery, useGetMeQuery, useGetOrderSummaryQuery, useGetOrdersQuery, useGetProductsQuery, useLegacyAdminLogoutMutation, useLogoutMutation, useCreateProductMutation, useUpdateOrderStatusMutation, useUpdateProductMutation } from '../services/api';
import { notify } from '../components/ToastNotifications';

function productInput(product, stock = product.stock) {
  return {
    name: product.name,
    description: product.description,
    category: product.category,
    price: Number(product.price),
    oldPrice: product.oldPrice === null || product.oldPrice === undefined ? null : Number(product.oldPrice),
    stock: Number(stock),
    image: product.image
  };
}

export default function AdminPage() {
  const { section = 'dashboard' } = useParams();
  const navigate = useNavigate();
  const { data: userData, isLoading: checkingUser } = useGetMeQuery();
  const { data: legacySession, isLoading: checkingLegacy } = useGetLegacyAdminSessionQuery();
  const isDatabaseAdmin = userData?.user?.role === 'admin';
  const isLegacyAdmin = Boolean(legacySession?.authenticated);
  const authenticated = isDatabaseAdmin || isLegacyAdmin;
  const { data: productData, isLoading: productsLoading, error: productsError } = useGetProductsQuery(
    { page: 1, limit: 100, sort: 'newest' },
    { skip: !authenticated }
  );
  const { data: orderData, isLoading: ordersLoading, error: ordersError } = useGetOrdersQuery(
    { page: 1, limit: 100 },
    { skip: !authenticated }
  );
  const { data: summary, isLoading: summaryLoading, error: summaryError } = useGetOrderSummaryQuery(undefined, { skip: !authenticated });
  const [createProduct] = useCreateProductMutation();
  const [updateProduct] = useUpdateProductMutation();
  const [deleteProduct] = useDeleteProductMutation();
  const [updateOrderStatus] = useUpdateOrderStatusMutation();
  const [logout] = useLogoutMutation();
  const [legacyLogout] = useLegacyAdminLogoutMutation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const products = productData?.products || [];
  const orders = orderData?.orders || [];
  const email = userData?.user?.email || legacySession?.email || '';
  const validSection = ['dashboard', 'products', 'inventory', 'orders', 'analytics'].includes(section) ? section : 'dashboard';
  const pending = orders.filter(order => !order.status || order.status === 'pending').length;
  const dataError = productsError || ordersError || summaryError;

  useEffect(() => {
    if (!checkingUser && !checkingLegacy && !authenticated) navigate('/admin/login', { replace: true });
  }, [authenticated, checkingLegacy, checkingUser, navigate]);

  async function handleLogout() {
    try {
      if (isDatabaseAdmin) await logout().unwrap();
      if (isLegacyAdmin) await legacyLogout().unwrap();
      navigate('/admin/login', { replace: true });
    } catch (error) {
      notify(getApiErrorMessage(error));
    }
  }

  async function submitProduct(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const oldPriceValue = String(form.get('oldPrice')).trim();
    const product = {
      name: String(form.get('name')).trim(),
      description: String(form.get('description')).trim(),
      category: String(form.get('category')).trim(),
      price: Number(form.get('price')),
      oldPrice: oldPriceValue ? Number(oldPriceValue) : null,
      stock: Number(form.get('stock')),
      image: String(form.get('image')).trim()
    };
    try {
      if (editing?.id) await updateProduct({ id: editing.id, ...product }).unwrap();
      else await createProduct(product).unwrap();
      setEditing(null);
      notify(editing?.id ? 'Product updated.' : 'Product created.');
    } catch (error) {
      notify(getApiErrorMessage(error));
    }
  }

  async function removeProduct(id) {
    if (!window.confirm('Delete this product from the store database?')) return;
    try {
      await deleteProduct(id).unwrap();
      notify('Product deleted.');
    } catch (error) {
      notify(getApiErrorMessage(error));
    }
  }

  async function saveStock(id, stock) {
    const product = products.find(item => item.id === id);
    if (!product) return;
    const amount = Number(stock);
    if (!Number.isInteger(amount) || amount < 0) {
      notify('Stock must be a nonnegative whole number.');
      return;
    }
    try {
      await updateProduct({ id, ...productInput(product, amount) }).unwrap();
      notify('Inventory updated.');
    } catch (error) {
      notify(getApiErrorMessage(error));
    }
  }

  async function saveOrderStatus(orderId, status) {
    try {
      await updateOrderStatus({ id: orderId, orderStatus: status }).unwrap();
      notify('Order status updated.');
    } catch (error) {
      notify(getApiErrorMessage(error));
    }
  }

  if (checkingUser || checkingLegacy) return <main className="admin-login-shell"><p>Checking admin session…</p></main>;
  if (!authenticated) return <Navigate to="/admin/login" replace />;
  if (productsLoading || ordersLoading) return <main className="admin-login-shell"><p>Loading store data…</p></main>;

  return (
    <div className={`admin-app${menuOpen ? ' mobile-nav-open' : ''}`} id="admin-app">
      <aside className="admin-sidebar" aria-label="Admin navigation">
        <Link className="admin-brand" to="/admin/dashboard"><span className="admin-brand-mark">A</span><span className="admin-brand-name">Aura<small>ADMIN</small></span></Link>
        <nav className="admin-nav">
          {[['dashboard', 'Dashboard'], ['products', 'Products'], ['inventory', 'Inventory'], ['orders', 'Orders'], ['analytics', 'Analytics']].map(([key, label]) => <Link key={key} className={`admin-nav-link${validSection === key ? ' active' : ''}`} to={`/admin/${key}`} aria-current={validSection === key ? 'page' : undefined}><span>{label}</span>{key === 'orders' && pending > 0 && <span className="admin-nav-count">{pending}</span>}</Link>)}
        </nav>
        <div className="admin-sidebar-footer"><Link className="admin-store-link" to="/">View storefront</Link><button className="admin-logout-button" type="button" onClick={handleLogout}>Sign out</button><div className="admin-account"><strong>Administrator</strong><small>{email}</small></div></div>
      </aside>
      {menuOpen && <button className="admin-sidebar-scrim" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}
      <section className="admin-main">
        <header className="admin-topbar"><button className="admin-icon-button admin-menu-toggle" type="button" aria-label={menuOpen ? 'Close navigation' : 'Open navigation'} aria-expanded={menuOpen} onClick={() => setMenuOpen(open => !open)}>☰</button><div className="admin-breadcrumb"><span>Workspace</span><span>/</span><strong>{validSection[0].toUpperCase() + validSection.slice(1)}</strong></div><span className="admin-environment"><span />Live database</span><ThemeToggle className="admin-theme-toggle" /></header>
        <main className="admin-content">
          {dataError && <div className="admin-notice" role="alert">{getApiErrorMessage(dataError)}</div>}
          {validSection === 'dashboard' && <Dashboard products={products} orders={orders} summary={summary} loading={summaryLoading} />}
          {validSection === 'products' && <ProductsAdmin products={products} onEdit={setEditing} onDelete={removeProduct} />}
          {validSection === 'inventory' && <InventoryAdmin products={products} onUpdate={saveStock} />}
          {validSection === 'orders' && <OrdersAdmin orders={orders} onStatus={saveOrderStatus} />}
          {validSection === 'analytics' && <AnalyticsAdmin products={products} orders={orders} summary={summary} />}
        </main>
      </section>
      {editing !== null && <ProductModal editing={editing} onClose={() => setEditing(null)} onSubmit={submitProduct} />}
      {validSection === 'products' && <button className="admin-button admin-button-primary" type="button" style={{ position: 'fixed', right: 24, bottom: 24 }} onClick={() => setEditing({})}>+ Add product</button>}
    </div>
  );
}

function Dashboard({ products, orders, summary, loading }) {
  const customers = new Set(orders.map(order => order.email).filter(Boolean)).size;
  const pending = orders.filter(order => !order.status || order.status === 'pending').length;
  return <><div className="admin-page-heading"><div><p className="admin-eyebrow">OVERVIEW</p><h1>Dashboard</h1><p>Store activity from your database.</p></div></div><div className="admin-stats-grid"><article className="admin-stat-card"><span>Total products</span><div className="admin-stat-value">{products.length}</div></article><article className="admin-stat-card"><span>Total orders</span><div className="admin-stat-value">{loading ? '…' : summary?.totalOrders ?? orders.length}</div></article><article className="admin-stat-card"><span>Pending orders</span><div className="admin-stat-value">{loading ? '…' : summary?.pendingOrders ?? pending}</div></article><article className="admin-stat-card"><span>Gross order value</span><div className="admin-stat-value">{loading ? '…' : formatCurrency(summary?.totalOrderValue || 0)}</div></article></div><RecentOrders orders={orders} /></>;
}

function ProductsAdmin({ products, onEdit, onDelete }) {
  const [query, setQuery] = useState('');
  const shown = products.filter(product => `${product.name} ${product.category}`.toLowerCase().includes(query.toLowerCase()));
  return <><div className="admin-page-heading"><div><p className="admin-eyebrow">CATALOG</p><h1>Products</h1><p>Manage products saved in MongoDB.</p></div></div><section className="admin-panel"><div className="admin-toolbar"><input className="admin-search" placeholder="Search products" value={query} onChange={event => setQuery(event.target.value)} /></div><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>PRODUCT</th><th>CATEGORY</th><th>PRICE</th><th>STOCK</th><th>ACTIONS</th></tr></thead><tbody>{shown.map(product => <tr key={product.id}><td><strong>{product.name}</strong></td><td>{product.category}</td><td>{formatCurrency(product.price)}</td><td>{product.stock}</td><td><button className="admin-row-button" type="button" onClick={() => onEdit(product)}>Edit</button>{' '}<button className="admin-row-button danger" type="button" onClick={() => onDelete(product.id)}>Delete</button></td></tr>)}</tbody></table></div></section></>;
}

function InventoryAdmin({ products, onUpdate }) {
  const [query, setQuery] = useState('');
  const shown = products.filter(product => `${product.name} ${product.category}`.toLowerCase().includes(query.toLowerCase()));
  return <><div className="admin-page-heading"><div><p className="admin-eyebrow">STOCK CONTROL</p><h1>Inventory</h1></div></div><section className="admin-panel"><div className="admin-toolbar"><input className="admin-search" placeholder="Search inventory" value={query} onChange={event => setQuery(event.target.value)} /></div><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>PRODUCT</th><th>QUANTITY</th><th>STATUS</th></tr></thead><tbody>{shown.map(product => <tr key={product.id}><td><strong>{product.name}</strong><br /><small>{product.category}</small></td><td><input key={`${product.id}-${product.stock}`} className="admin-inline-input" type="number" min="0" defaultValue={product.stock} onBlur={event => onUpdate(product.id, event.target.value)} /></td><td><span className="admin-badge">{Number(product.stock) === 0 ? 'Out of stock' : Number(product.stock) <= 10 ? 'Low stock' : 'In stock'}</span></td></tr>)}</tbody></table></div></section></>;
}

function OrdersAdmin({ orders, onStatus }) {
  const [query, setQuery] = useState('');
  const shown = orders.filter(order => `${order.orderId} ${order.customerName} ${order.email}`.toLowerCase().includes(query.toLowerCase()));
  return <><div className="admin-page-heading"><div><p className="admin-eyebrow">FULFILMENT</p><h1>Orders</h1></div></div><section className="admin-panel"><div className="admin-toolbar"><input className="admin-search" placeholder="Search orders" value={query} onChange={event => setQuery(event.target.value)} /></div><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>ORDER</th><th>CUSTOMER</th><th>TOTAL</th><th>FULFILMENT</th></tr></thead><tbody>{shown.map(order => <tr key={order.orderId}><td><strong>{order.orderId}</strong></td><td>{order.customerName}<br /><small>{order.email}</small></td><td>{formatCurrency(order.total)}</td><td><select value={order.status || 'pending'} onChange={event => onStatus(order.orderId, event.target.value)}><option value="pending">Pending</option><option value="confirmed">Confirmed</option><option value="shipped">Shipped</option><option value="delivered">Delivered</option><option value="cancelled">Cancelled</option></select></td></tr>)}</tbody></table></div></section></>;
}

function AnalyticsAdmin({ products, orders, summary }) {
  const quantities = useMemo(() => {
    const result = {};
    orders.forEach(order => (order.items || []).forEach(item => { result[item.name] = (result[item.name] || 0) + (Number(item.quantity) || 0); }));
    return Object.entries(result).sort((a, b) => b[1] - a[1]).slice(0, 5);
  }, [orders]);
  const low = products.filter(product => Number(product.stock) > 0 && Number(product.stock) <= 10).length;
  const out = products.filter(product => Number(product.stock) === 0).length;
  return <><div className="admin-page-heading"><div><p className="admin-eyebrow">STORE PERFORMANCE</p><h1>Analytics</h1></div></div><div className="admin-stats-grid"><article className="admin-stat-card"><span>Orders recorded</span><div className="admin-stat-value">{summary?.totalOrders ?? orders.length}</div></article><article className="admin-stat-card"><span>Gross order value</span><div className="admin-stat-value">{formatCurrency(summary?.totalOrderValue || 0)}</div></article><article className="admin-stat-card"><span>Paid order value</span><div className="admin-stat-value">{formatCurrency(summary?.paidOrderValue || 0)}</div></article><article className="admin-stat-card"><span>Low stock / out of stock</span><div className="admin-stat-value">{low} / {out}</div></article></div><section className="admin-panel"><div className="admin-panel-header"><h2>Best-selling products</h2></div><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>PRODUCT</th><th>UNITS</th></tr></thead><tbody>{quantities.map(([name, quantity]) => <tr key={name}><td>{name}</td><td>{quantity}</td></tr>)}</tbody></table></div></section></>;
}

function RecentOrders({ orders }) {
  return <section className="admin-panel" style={{ marginTop: 16 }}><div className="admin-panel-header"><h2>Recent orders</h2></div><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>ORDER</th><th>CUSTOMER</th><th>TOTAL</th><th>STATUS</th></tr></thead><tbody>{orders.slice(0, 5).map(order => <tr key={order.orderId}><td><strong>{order.orderId}</strong></td><td>{order.customerName}</td><td>{formatCurrency(order.total)}</td><td>{order.status || 'pending'}</td></tr>)}</tbody></table></div></section>;
}

function ProductModal({ editing, onClose, onSubmit }) {
  return <div className="admin-modal-backdrop"><section className="admin-modal" role="dialog" aria-modal="true"><div className="admin-modal-heading"><h2>{editing.id ? 'Edit product' : 'Add product'}</h2><button className="admin-icon-button" type="button" onClick={onClose}>×</button></div><form onSubmit={onSubmit}><div className="admin-field"><label>Product name<input name="name" defaultValue={editing.name || ''} required maxLength={200} /></label></div><div className="admin-field"><label>Description<textarea name="description" rows="3" defaultValue={editing.description || ''} required /></label></div><div className="admin-form-grid"><div className="admin-field"><label>Price<input name="price" type="number" step="0.01" min="0.01" defaultValue={editing.price || ''} required /></label></div><div className="admin-field"><label>Category<input name="category" defaultValue={editing.category || ''} required /></label></div><div className="admin-field"><label>Stock<input name="stock" type="number" min="0" step="1" defaultValue={editing.stock ?? 0} required /></label></div><div className="admin-field"><label>Previous price<input name="oldPrice" type="number" step="0.01" min="0" defaultValue={editing.oldPrice || ''} /></label></div></div><div className="admin-field"><label>Image URL<input name="image" type="url" defaultValue={editing.image || ''} required /></label></div><div className="admin-modal-actions"><button className="admin-button admin-button-secondary" type="button" onClick={onClose}>Cancel</button><button className="admin-button admin-button-primary" type="submit">Save product</button></div></form></section></div>;
}
