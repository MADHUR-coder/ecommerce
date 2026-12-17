import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { formatCurrency } from '../data/catalog';
import { clearCart } from '../features/cart/cartSlice';
import { productMatches } from '../utils/store';
import {
  getApiErrorMessage,
  useCreateOrderMutation,
  useGetMeQuery,
  useGetProductsQuery
} from '../services/api';

export default function CheckoutPage() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const cart = useSelector(state => state.cart);
  const { data: userData } = useGetMeQuery();
  const { data: productData, isLoading: productsLoading, error: productsError } = useGetProductsQuery({ limit: 100 });
  const [createOrder, { isLoading: submitting }] = useCreateOrderMutation();
  const [shipping, setShipping] = useState('standard');
  const [payment, setPayment] = useState('card');
  const [errorMessage, setErrorMessage] = useState('');
  const [fullName, setFullName] = useState('');
  const products = productData?.products || [];
  const items = cart.map(saved => ({
    saved,
    product: products.find(product => productMatches(saved, product))
  }));
  const subtotalCents = items.reduce((sum, { saved, product }) => (
    sum + Math.round(Number(product?.price ?? saved.price) * 100) * (Number(saved.quantity) || 0)
  ), 0);
  const shippingCents = shipping === 'express' ? 2500 : (subtotalCents > 10000 ? 0 : 1000);
  const discountCents = subtotalCents > 20000 ? Math.round(subtotalCents * 0.05) : 0;
  const totalCents = subtotalCents + shippingCents - discountCents;
  const stockInvalid = items.some(({ saved, product }) => (
    !product || product.stock < 1 || saved.quantity > product.stock
  ));

  useEffect(() => {
    if (userData?.user?.name) setFullName(userData.user.name);
  }, [userData?.user?.name]);

  if (!cart.length) return <Navigate to="/cart" replace />;

  async function placeOrder(event) {
    event.preventDefault();
    setErrorMessage('');
    if (productsError || stockInvalid) {
      setErrorMessage(productsError ? getApiErrorMessage(productsError) : 'One or more products are unavailable or have insufficient stock.');
      return;
    }

    const form = new FormData(event.currentTarget);
    const shippingAddress = {
      recipientName: String(form.get('fullName')).trim(),
      addressLine1: String(form.get('address')).trim(),
      addressLine2: String(form.get('addressLine2')).trim(),
      city: String(form.get('city')).trim(),
      state: String(form.get('state')).trim(),
      postalCode: String(form.get('pincode')).trim(),
      country: String(form.get('country')).trim(),
      phone: String(form.get('phone')).trim()
    };

    try {
      const order = await createOrder({
        items: items.map(({ saved, product }) => ({
          productId: product.id,
          quantity: Number(saved.quantity)
        })),
        shippingAddress,
        shippingMethod: shipping
      }).unwrap();
      dispatch(clearCart());
      navigate(`/order-success?order=${encodeURIComponent(order.orderId)}`, { replace: true, state: { justPlaced: true } });
    } catch (requestError) {
      setErrorMessage(getApiErrorMessage(requestError));
    }
  }

  return (
    <main className="container" style={{ padding: 'var(--spacing-xxl) 0' }}>
      <h1 style={{ marginBottom: 'var(--spacing-lg)' }}>Checkout</h1>
      {productsLoading && <p className="loading-state">Checking product prices and stock…</p>}
      {productsError && <p className="error-state" role="alert">{getApiErrorMessage(productsError)}</p>}
      <div className="checkout-layout">
        <form id="checkout-form" className="checkout-form" onSubmit={placeOrder}>
          <div className="form-section"><h2>1. Customer Information</h2><div className="form-grid"><div className="form-group" style={{ gridColumn: '1/-1' }}><label className="form-label" htmlFor="fullName">Full Name</label><input id="fullName" name="fullName" className="form-control" value={fullName} onChange={event => setFullName(event.target.value)} required maxLength={100} /></div><div className="form-group"><label className="form-label" htmlFor="email">Email Address</label><input id="email" name="email" type="email" className="form-control" value={userData?.user?.email || ''} readOnly /></div><div className="form-group"><label className="form-label" htmlFor="phone">Phone Number</label><input id="phone" name="phone" type="tel" className="form-control" required maxLength={30} /></div></div></div>
          <div className="form-section"><h2>2. Delivery Address</h2><div className="form-grid"><div className="form-group" style={{ gridColumn: '1/-1' }}><label className="form-label" htmlFor="address">Street Address</label><input id="address" name="address" className="form-control" required maxLength={200} /></div><div className="form-group" style={{ gridColumn: '1/-1' }}><label className="form-label" htmlFor="addressLine2">Apartment, suite, etc. (optional)</label><input id="addressLine2" name="addressLine2" className="form-control" maxLength={200} /></div><div className="form-group"><label className="form-label" htmlFor="city">City</label><input id="city" name="city" className="form-control" required maxLength={100} /></div><div className="form-group"><label className="form-label" htmlFor="state">State / Province</label><input id="state" name="state" className="form-control" required maxLength={100} /></div><div className="form-group"><label className="form-label" htmlFor="pincode">Pincode / ZIP</label><input id="pincode" name="pincode" className="form-control" required maxLength={20} /></div><div className="form-group"><label className="form-label" htmlFor="country">Country</label><input id="country" name="country" className="form-control" required maxLength={100} /></div></div></div>
          <div className="form-section"><h2>3. Shipping Method</h2><div className="radio-group"><label className="radio-card"><input type="radio" name="shipping" value="standard" checked={shipping === 'standard'} onChange={() => setShipping('standard')} /><div className="radio-content"><span className="radio-title">Standard Delivery</span><span className="radio-desc">3-5 business days</span></div><span className="radio-price">₹10.00 or free over ₹100</span></label><label className="radio-card"><input type="radio" name="shipping" value="express" checked={shipping === 'express'} onChange={() => setShipping('express')} /><div className="radio-content"><span className="radio-title">Express Delivery</span><span className="radio-desc">1-2 business days</span></div><span className="radio-price">₹25.00</span></label></div></div>
          <div className="form-section"><h2>4. Payment Method</h2><div className="radio-group">{[['card', 'Credit / Debit Card'], ['upi', 'UPI'], ['cod', 'Cash on Delivery']].map(([value, label]) => <label className="radio-card" key={value}><input type="radio" name="payment" value={value} checked={payment === value} onChange={() => setPayment(value)} /><div className="radio-content"><span className="radio-title">{label}</span></div></label>)}</div><p className="auth-help-text">Demo checkout only: no payment is collected. Payment status remains pending.</p></div>
          {errorMessage && <p className="error-state" role="alert">{errorMessage}</p>}
          {stockInvalid && !productsLoading && <p className="error-state" role="alert">One or more items are unavailable or exceed current stock. Return to your cart to review them.</p>}
          <button type="submit" className="btn btn-primary btn-block" style={{ fontSize: '1.1rem', padding: '1rem' }} disabled={submitting || productsLoading || Boolean(productsError) || stockInvalid}>{submitting ? 'Placing order…' : 'Place Order'}</button>
        </form>
        <aside className="checkout-summary"><h3>Order Summary</h3><div className="checkout-items">{items.map(({ saved, product }) => {
          const item = product || saved;
          return <div className="checkout-item" key={saved.productId || saved.id}><img src={item.image} alt={item.name} className="checkout-item-img" /><div className="checkout-item-info"><div className="checkout-item-name">{item.name}</div><div className="checkout-item-meta">Qty: {saved.quantity}</div></div><div className="checkout-item-price">{formatCurrency(Number(item.price) * saved.quantity)}</div></div>;
        })}</div><div className="summary-divider"></div><div className="summary-row"><span>Subtotal</span><span>{formatCurrency(subtotalCents / 100)}</span></div><div className="summary-row"><span>Shipping</span><span>{shippingCents === 0 ? 'Free' : formatCurrency(shippingCents / 100)}</span></div><div className="summary-row"><span>Discount</span><span>-{formatCurrency(discountCents / 100)}</span></div><div className="summary-divider"></div><div className="summary-total"><span>Total</span><span>{formatCurrency(totalCents / 100)}</span></div></aside>
      </div>
    </main>
  );
}
