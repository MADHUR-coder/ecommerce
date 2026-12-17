import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import ProductCard from '../components/ProductCard';
import { formatCurrency } from '../data/catalog';
import { addCartItem } from '../features/cart/cartSlice';
import { toggleWishlistItem } from '../features/wishlist/wishlistSlice';
import { productMatches, recordRecentlyViewed } from '../utils/store';
import { getApiErrorMessage, useGetProductQuery, useGetProductsQuery } from '../services/api';
import { notify } from '../components/ToastNotifications';

export default function ProductDetailsPage() {
  const { id } = useParams();
  const dispatch = useDispatch();
  const wishlist = useSelector(state => state.wishlist);
  const { data: product, isLoading, error } = useGetProductQuery(id);
  const { data: relatedData } = useGetProductsQuery(
    { category: product?.category, limit: 5, sort: 'featured' },
    { skip: !product?.category }
  );
  const [quantity, setQuantity] = useState(1);
  const [imageFilter, setImageFilter] = useState('');

  useEffect(() => {
    if (product) recordRecentlyViewed(product);
  }, [product]);

  if (isLoading) return <main className="container loading-state">Loading product…</main>;
  if (error || !product) return <main className="container" style={{ padding: 'var(--spacing-xxl) 0' }}><div className="error-state"><h1>{error ? 'Could not load product' : 'Product not found'}</h1>{error && <p role="alert">{getApiErrorMessage(error)}</p>}<Link className="btn btn-primary" to="/products">Back to Shop</Link></div></main>;

  const wishlisted = wishlist.some(item => productMatches(item, product));
  const related = (relatedData?.products || []).filter(item => item.id !== product.id).slice(0, 4);

  return (
    <>
      <div className="breadcrumb container"><Link to="/">Home</Link><span className="separator">/</span><Link to="/products">Shop</Link><span className="separator">/</span><span>{product.name}</span></div>
      <main className="container product-details-layout">
        <div className="product-gallery"><div className="main-image-container"><img src={product.image} alt={product.name} className="main-image" style={{ filter: imageFilter }} /></div><div className="thumbnail-list">{['', 'grayscale(100%)', 'sepia(100%)'].map((filter, index) => <button key={index} type="button" className={`thumbnail${imageFilter === filter ? ' active' : ''}`} onClick={() => setImageFilter(filter)}><img src={product.image} alt="" style={{ filter }} /></button>)}</div></div>
        <div className="product-info-section">
          <div className="pd-category">{product.category}</div><h1 className="pd-title">{product.name}</h1>
          <div className="pd-rating">★ {product.rating}<span className="pd-reviews">({product.reviews} reviews)</span></div>
          <div className="pd-price-container"><div className="pd-price">{formatCurrency(product.price)}</div>{product.oldPrice && <div className="pd-old-price">{formatCurrency(product.oldPrice)}</div>}{product.discount > 0 && <div className="pd-discount">{product.discount}% OFF</div>}</div>
          <p className="pd-description">{product.description}</p>
          <div className={`pd-stock${product.stock <= 10 ? ' low' : ''}`}>{product.stock > 0 ? `In Stock (${product.stock})` : 'Out of Stock'}</div>
          <div className="pd-actions"><div className="qty-selector"><button type="button" className="qty-btn" disabled={quantity <= 1} onClick={() => setQuantity(value => Math.max(1, value - 1))}>-</button><input type="number" className="qty-input" value={quantity} min="1" max={product.stock} onChange={event => setQuantity(Math.min(product.stock, Math.max(1, Number(event.target.value) || 1)))} /><button type="button" className="qty-btn" disabled={quantity >= product.stock} onClick={() => setQuantity(value => Math.min(product.stock, value + 1))}>+</button></div><button type="button" className="btn btn-primary add-to-cart-btn" disabled={product.stock === 0} onClick={() => { dispatch(addCartItem({ product, quantity })); notify(`${product.name} added to cart`); }}>Add to Cart</button><button type="button" className={`wishlist-btn${wishlisted ? ' is-wishlisted' : ''}`} aria-pressed={wishlisted} onClick={() => { dispatch(toggleWishlistItem(product)); notify(wishlisted ? 'Removed from wishlist' : 'Added to wishlist'); }}>♡</button></div>
        </div>
      </main>
      {related.length > 0 && <section className="container" style={{ marginTop: 'var(--spacing-xxl)', marginBottom: 'var(--spacing-xxl)' }}><h2 style={{ marginBottom: 'var(--spacing-lg)' }}>You Might Also Like</h2><div className="related-grid">{related.map(item => <ProductCard key={item.id} product={item} />)}</div></section>}
    </>
  );
}
