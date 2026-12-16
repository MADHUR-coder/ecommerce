import { useState } from 'react';
import { Link } from 'react-router-dom';
import ProductCard from '../components/ProductCard';
import { getProducts } from '../data/catalog';
import { getWishlist } from '../utils/store';

export default function WishlistPage() {
  const [, setRevision] = useState(0);
  const saved = getWishlist();
  const products = saved.map(item => getProducts().find(product => Number(product.id) === Number(item.id)) || item);

  return (
    <main className="container wishlist-page">
      <div className="section-header"><h1>Your Wishlist</h1><p>Saved products stay here in this browser.</p></div>
      {products.length ? (
        <div className="product-grid">
          {products.map(product => <ProductCard key={product.id} product={product} onWishlistChange={() => setRevision(value => value + 1)} />)}
        </div>
      ) : (
        <section className="wishlist-empty"><span className="empty-cart-icon" aria-hidden="true">♡</span><h2>Your wishlist is empty</h2><p>Use the heart on a product to save it here.</p><Link className="btn btn-primary" to="/products">Browse products</Link></section>
      )}
    </main>
  );
}
