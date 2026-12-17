import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { formatCurrency } from '../data/catalog';
import { productMatches } from '../utils/store';
import { addCartItem } from '../features/cart/cartSlice';
import { toggleWishlistItem } from '../features/wishlist/wishlistSlice';
import { notify } from './ToastNotifications';

export default function ProductCard({ product }) {
  const dispatch = useDispatch();
  const wishlist = useSelector(state => state.wishlist);
  const wishlisted = wishlist.some(item => productMatches(item, product));

  function handleWishlist() {
    dispatch(toggleWishlistItem(product));
    notify(wishlisted ? 'Removed from wishlist' : 'Added to wishlist');
  }

  function handleAddToCart() {
    if (Number(product.stock) > 0) {
      dispatch(addCartItem({ product }));
      notify(`${product.name} added to cart`);
    }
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
