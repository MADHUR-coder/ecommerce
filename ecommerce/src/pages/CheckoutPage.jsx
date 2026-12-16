import { useMemo, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { formatCurrency } from '../data/catalog';
import { getCart, saveCart } from '../utils/store';

export default function CheckoutPage() {
  const navigate = useNavigate();
  const [cart] = useState(getCart);
  const [shipping, setShipping] = useState('standard');
  const [payment, setPayment] = useState('card');
  const subtotal = useMemo(() => cart.reduce((sum, item) => sum + Number(item.price) * (Number(item.quantity) || 0), 0), [cart]);
  const shippingCost = shipping === 'express' ? 25 : (subtotal > 100 ? 0 : 10);
  const discount = subtotal > 200 ? subtotal * 0.05 : 0;
  const total = subtotal + shippingCost - discount;

  if (!cart.length) return <Navigate to="/cart" replace />;

  function placeOrder(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const order = {
      orderId: `ORD-${Math.floor(100000 + Math.random() * 900000)}`,
      date: new Date().toISOString(),
      items: cart,
      total,
      customerName: String(form.get('fullName')),
      email: String(form.get('email')),
      status: 'pending',
      paymentStatus: 'pending',
      paymentMethod: payment
    };
    const stored = JSON.parse(localStorage.getItem('aura_orders') || '[]');
    const orders = Array.isArray(stored) ? stored : [];
    orders.unshift(order);
    localStorage.setItem('aura_orders', JSON.stringify(orders));
    localStorage.setItem('aura_last_order', JSON.stringify(order));
    saveCart([]);
    navigate('/order-success');
  }

  return (
    <main className="container" style={{ padding: 'var(--spacing-xxl) 0' }}>
      <h1 style={{ marginBottom: 'var(--spacing-lg)' }}>Checkout</h1>
      <div className="checkout-layout">
        <form id="checkout-form" className="checkout-form" onSubmit={placeOrder}>
          <div className="form-section"><h2>1. Customer Information</h2><div className="form-grid"><div className="form-group" style={{ gridColumn: '1/-1' }}><label className="form-label" htmlFor="fullName">Full Name</label><input id="fullName" name="fullName" className="form-control" required /></div><div className="form-group"><label className="form-label" htmlFor="email">Email Address</label><input id="email" name="email" type="email" className="form-control" required /></div><div className="form-group"><label className="form-label" htmlFor="phone">Phone Number</label><input id="phone" name="phone" type="tel" className="form-control" required /></div></div></div>
          <div className="form-section"><h2>2. Delivery Address</h2><div className="form-grid"><div className="form-group" style={{ gridColumn: '1/-1' }}><label className="form-label" htmlFor="address">Street Address</label><input id="address" name="address" className="form-control" required /></div><div className="form-group"><label className="form-label" htmlFor="city">City</label><input id="city" name="city" className="form-control" required /></div><div className="form-group"><label className="form-label" htmlFor="state">State / Province</label><input id="state" name="state" className="form-control" required /></div><div className="form-group"><label className="form-label" htmlFor="pincode">Pincode / ZIP</label><input id="pincode" name="pincode" className="form-control" required /></div></div></div>
          <div className="form-section"><h2>3. Shipping Method</h2><div className="radio-group"><label className="radio-card"><input type="radio" name="shipping" value="standard" checked={shipping === 'standard'} onChange={() => setShipping('standard')} /><div className="radio-content"><span className="radio-title">Standard Delivery</span><span className="radio-desc">3-5 business days</span></div><span className="radio-price">₹10.00</span></label><label className="radio-card"><input type="radio" name="shipping" value="express" checked={shipping === 'express'} onChange={() => setShipping('express')} /><div className="radio-content"><span className="radio-title">Express Delivery</span><span className="radio-desc">1-2 business days</span></div><span className="radio-price">₹25.00</span></label></div></div>
          <div className="form-section"><h2>4. Payment Method</h2><div className="radio-group">{[['card', 'Credit / Debit Card'], ['upi', 'UPI'], ['cod', 'Cash on Delivery']].map(([value, label]) => <label className="radio-card" key={value}><input type="radio" name="payment" value={value} checked={payment === value} onChange={() => setPayment(value)} /><div className="radio-content"><span className="radio-title">{label}</span></div></label>)}</div>{payment === 'card' && <div className="card-details-form" style={{ marginTop: 15 }}><div className="form-group"><label className="form-label" htmlFor="cardNumber">Card Number</label><input id="cardNumber" className="form-control" placeholder="0000 0000 0000 0000" /></div><div className="form-grid"><div className="form-group"><label className="form-label" htmlFor="expiry">Expiry (MM/YY)</label><input id="expiry" className="form-control" placeholder="MM/YY" /></div><div className="form-group"><label className="form-label" htmlFor="cvv">CVV</label><input id="cvv" className="form-control" placeholder="123" /></div></div></div>}</div>
          <button type="submit" className="btn btn-primary btn-block" style={{ fontSize: '1.1rem', padding: '1rem' }}>Place Order</button>
        </form>
        <aside className="checkout-summary"><h3>Order Summary</h3><div className="checkout-items">{cart.map(item => <div className="checkout-item" key={item.id}><img src={item.image} alt={item.name} className="checkout-item-img" /><div className="checkout-item-info"><div className="checkout-item-name">{item.name}</div><div className="checkout-item-meta">Qty: {item.quantity}</div></div><div className="checkout-item-price">{formatCurrency(item.price * item.quantity)}</div></div>)}</div><div className="summary-divider"></div><div className="summary-row"><span>Subtotal</span><span>{formatCurrency(subtotal)}</span></div><div className="summary-row"><span>Shipping</span><span>{shippingCost === 0 ? 'Free' : formatCurrency(shippingCost)}</span></div><div className="summary-row"><span>Discount</span><span>-{formatCurrency(discount)}</span></div><div className="summary-divider"></div><div className="summary-total"><span>Total</span><span>{formatCurrency(total)}</span></div></aside>
      </div>
    </main>
  );
}
