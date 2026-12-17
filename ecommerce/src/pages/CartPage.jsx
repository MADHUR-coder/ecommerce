import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { formatCurrency } from '../data/catalog';
import { removeCartItem, setCartQuantity } from '../features/cart/cartSlice';
import { productMatches } from '../utils/store';
import { getApiErrorMessage, useGetProductsQuery } from '../services/api';

export default function CartPage() {
  const cart = useSelector(state => state.cart);
  const dispatch = useDispatch();
  const { data, isLoading, error, refetch } = useGetProductsQuery({ limit: 100 });
  const products = data?.products || [];
  const items = cart.map(item => ({
    saved: item,
    product: products.find(product => productMatches(item, product))
  }));
  const subtotal = items.reduce((sum, { saved, product }) => (
    sum + Number(product?.price ?? saved.price) * (Number(saved.quantity) || 0)
  ), 0);
  const shipping = subtotal > 100 ? 0 : 10;
  const discount = subtotal > 200 ? subtotal * 0.05 : 0;
  const total = subtotal + shipping - discount;
  const unavailable = items.some(({ saved, product }) => (
    !product || product.stock < saved.quantity || product.stock < 1
  ));

  function update(item, product, change) {
    const quantity = (Number(item.quantity) || 1) + change;
    dispatch(setCartQuantity({
      productId: item.productId || item.id,
      quantity,
      stock: product?.stock || 1
    }));
  }

  return (
    <main className="container" style={{ padding: 'var(--spacing-xxl) 0' }}>
      <h1 style={{ marginBottom: 'var(--spacing-lg)' }}>Your Cart</h1>
      {cart.length ? (
        <>
          {isLoading && <p className="loading-state">Checking current product prices and stock…</p>}
          {error && <div className="error-state" role="alert"><p>{getApiErrorMessage(error)}</p><button className="btn btn-primary" type="button" onClick={refetch}>Try again</button></div>}
          <div className="cart-layout">
            <div className="cart-items">{items.map(({ saved, product }) => {
              const item = product || saved;
              const quantity = Number(saved.quantity) || 1;
              const unavailableItem = !product || product.stock < quantity || product.stock < 1;
              const key = saved.productId || saved.id;
              return <div className="cart-item" key={key}>
                <img src={item.image} alt={item.name} className="cart-item-image" />
                <div className="cart-item-info"><Link to={`/products/${key}`} className="cart-item-name">{item.name}</Link><span className="cart-item-price">{formatCurrency(item.price)}</span>{unavailableItem && <small className="error-text">{!product ? 'No longer available' : 'Requested quantity exceeds available stock'}</small>}</div>
                <div className="cart-item-qty"><button className="qty-btn" type="button" aria-label={`Decrease ${item.name} quantity`} disabled={quantity <= 1} onClick={() => update(saved, product, -1)}>-</button><input type="number" className="qty-input" value={quantity} readOnly aria-label={`${item.name} quantity`} /><button className="qty-btn" type="button" aria-label={`Increase ${item.name} quantity`} disabled={!product || quantity >= product.stock} onClick={() => update(saved, product, 1)}>+</button></div>
                <div className="cart-item-total">{formatCurrency(Number(item.price) * quantity)}</div>
                <button className="remove-btn" type="button" aria-label={`Remove ${item.name}`} onClick={() => dispatch(removeCartItem(key))}>×</button>
              </div>;
            })}</div>
            <div className="cart-summary"><h3>Order Summary</h3><div className="summary-row"><span>Subtotal</span><span>{formatCurrency(subtotal)}</span></div><div className="summary-row"><span>Shipping</span><span>{shipping === 0 ? 'Free' : formatCurrency(shipping)}</span></div><div className="summary-row"><span>Discount</span><span style={{ color: 'var(--success)' }}>-{formatCurrency(discount)}</span></div><div className="summary-total"><span>Total</span><span>{formatCurrency(total)}</span></div>{unavailable && <p className="error-text" role="alert">Update or remove unavailable items before checkout.</p>}<Link to="/checkout" aria-disabled={isLoading || Boolean(error) || unavailable} className={`btn btn-primary btn-block${isLoading || error || unavailable ? ' disabled' : ''}`} onClick={event => { if (isLoading || error || unavailable) event.preventDefault(); }}>Proceed to Checkout</Link><Link to="/products" className="btn btn-outline btn-block" style={{ marginTop: 10 }}>Continue Shopping</Link></div>
          </div>
        </>
      ) : <div className="empty-cart-state"><span className="empty-cart-icon" aria-hidden="true">◇</span><h2>Your cart is empty</h2><p style={{ color: 'var(--muted)', marginBottom: 'var(--spacing-lg)' }}>Looks like you haven't added anything to your cart yet.</p><Link to="/products" className="btn btn-primary">Start Shopping</Link></div>}
    </main>
  );
}
