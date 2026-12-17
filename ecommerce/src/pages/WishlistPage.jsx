import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import ProductCard from '../components/ProductCard';
import { productMatches } from '../utils/store';
import { getApiErrorMessage, useGetProductsQuery } from '../services/api';

export default function WishlistPage() {
  const saved = useSelector(state => state.wishlist);
  const { data, isLoading, error, refetch } = useGetProductsQuery({ limit: 100 }, { skip: saved.length === 0 });
  const availableProducts = data?.products || [];
  const products = saved
    .map(item => availableProducts.find(product => productMatches(item, product)))
    .filter(Boolean);

  return (
    <main className="container wishlist-page">
      <div className="section-header"><h1>Your Wishlist</h1><p>Saved products stay here in this browser.</p></div>
      {isLoading ? <p className="loading-state">Loading your saved products…</p> : error ? <div className="error-state" role="alert"><p>{getApiErrorMessage(error)}</p><button className="btn btn-primary" type="button" onClick={refetch}>Try again</button></div> : products.length ? (
        <>
          {products.length < saved.length && <p className="error-text" role="status">Some saved products are no longer available.</p>}
          <div className="product-grid">{products.map(product => <ProductCard key={product.id} product={product} />)}</div>
        </>
      ) : (
        <section className="wishlist-empty"><span className="empty-cart-icon" aria-hidden="true">♡</span><h2>{saved.length ? 'Saved products are unavailable' : 'Your wishlist is empty'}</h2><p>Use the heart on a product to save it here.</p><Link className="btn btn-primary" to="/products">Browse products</Link></section>
      )}
    </main>
  );
}
