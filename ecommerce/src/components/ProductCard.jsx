import { Link } from 'react-router-dom';
import { formatCurrency } from '../data/catalog';
import { addToCart, getWishlist, toggleWishlist } from '../utils/store';
import { notify } from './ToastNotifications';

export default function ProductCard({ product, onWishlistChange }) {
  const wishlist = getWishlist();
  const wishlisted = wishlist.some(item => Number(item.id) === Number(product.id));

  function handleWishlist() {
    toggleWishlist(product);
    if (onWishlistChange) onWishlistChange();
    notify(wishlisted ? 'Removed from wishlist' : 'Added to wishlist');
  }

  function handleAddToCart() {
    if (addToCart(product)) notify(`${product.name} added to cart`);
  }

  return (
    <article className="product-card">
      {Number(product.discount) > 0 && <span className="product-badge">-{product.discount}%</span>}
      <div className="product-image-container">
        <Link to={`/products/${product.id}`}><img className="product-image" src={product.image} alt={product.name} /></Link>
        <div className="product-actions-overlay">
          <button className="btn-icon" type="button" aria-label="Add to cart" disabled={Number(product.stock) <= 0} onClick={handleAddToCart}>＋</button>
          <button className={`btn-icon${wishlisted ? ' is-wishlisted' : ''}`} type="button" aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'} aria-pressed={wishlisted} onClick={handleWishlist}>♡</button>
        </div>
      </div>
      <div className="product-info">
        <span className="product-category">{product.category}</span>
        <Link to={`/products/${product.id}`} className="product-name">{product.name}</Link>
        <div className="product-rating"><span className="product-rating-score">★ {product.rating}</span><span className="product-reviews">({product.reviews})</span></div>
        <div className="product-price-row"><span className="product-price">{formatCurrency(product.price)}</span>{product.oldPrice && <span className="product-old-price">{formatCurrency(product.oldPrice)}</span>}</div>
      </div>
    </article>
  );
}
