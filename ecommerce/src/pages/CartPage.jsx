import { useState } from 'react';
import { Link } from 'react-router-dom';
import { formatCurrency } from '../data/catalog';
import { getCart, saveCart } from '../utils/store';

export default function CartPage() {
  const [cart, setCart] = useState(getCart);
  const subtotal = cart.reduce((sum, item) => sum + Number(item.price) * (Number(item.quantity) || 0), 0);
  const shipping = subtotal > 100 ? 0 : 10;
  const discount = subtotal > 200 ? subtotal * 0.05 : 0;
  const total = subtotal + shipping - discount;

  function update(index, change) {
    const next = cart.map((item, itemIndex) => itemIndex === index ? { ...item, quantity: Math.max(1, (Number(item.quantity) || 1) + change) } : item);
    setCart(next);
    saveCart(next);
  }

  function remove(index) {
    const next = cart.filter((_, itemIndex) => itemIndex !== index);
    setCart(next);
    saveCart(next);
  }

  return (
    <main className="container" style={{ padding: 'var(--spacing-xxl) 0' }}>
      <h1 style={{ marginBottom: 'var(--spacing-lg)' }}>Your Cart</h1>
      {cart.length ? (
        <div className="cart-layout">
          <div className="cart-items">{cart.map((item, index) => <div className="cart-item" key={item.id}><img src={item.image} alt={item.name} className="cart-item-image" /><div className="cart-item-info"><Link to={`/products/${item.id}`} className="cart-item-name">{item.name}</Link><span className="cart-item-price">{formatCurrency(item.price)}</span></div><div className="cart-item-qty"><button className="qty-btn" type="button" onClick={() => update(index, -1)}>-</button><input type="number" className="qty-input" value={item.quantity} readOnly /><button className="qty-btn" type="button" onClick={() => update(index, 1)}>+</button></div><div className="cart-item-total">{formatCurrency(item.price * item.quantity)}</div><button className="remove-btn" type="button" aria-label={`Remove ${item.name}`} onClick={() => remove(index)}>×</button></div>)}</div>
          <div className="cart-summary"><h3>Order Summary</h3><div className="summary-row"><span>Subtotal</span><span>{formatCurrency(subtotal)}</span></div><div className="summary-row"><span>Shipping</span><span>{shipping === 0 ? 'Free' : formatCurrency(shipping)}</span></div><div className="summary-row"><span>Discount</span><span style={{ color: 'var(--success)' }}>-{formatCurrency(discount)}</span></div><div className="summary-total"><span>Total</span><span>{formatCurrency(total)}</span></div><Link to="/checkout" className="btn btn-primary btn-block">Proceed to Checkout</Link><Link to="/products" className="btn btn-outline btn-block" style={{ marginTop: 10 }}>Continue Shopping</Link></div>
        </div>
      ) : <div className="empty-cart-state"><span className="empty-cart-icon" aria-hidden="true">◇</span><h2>Your cart is empty</h2><p style={{ color: 'var(--muted)', marginBottom: 'var(--spacing-lg)' }}>Looks like you haven't added anything to your cart yet.</p><Link to="/products" className="btn btn-primary">Start Shopping</Link></div>}
    </main>
  );
}
