import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Dumbbell, Gem, House, Monitor, Shirt, Sparkles, Tag } from 'lucide-react';
import ProductCard from '../components/ProductCard';
import { getRecentlyViewed, productMatches } from '../utils/store';
import { getApiErrorMessage, useGetProductsQuery } from '../services/api';

const slides = [
  'https://images.unsplash.com/photo-1441986300917-64674bd600d8?ixlib=rb-4.0.3&auto=format&fit=crop&w=1600&q=80',
  'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?ixlib=rb-4.0.3&auto=format&fit=crop&w=1600&q=80',
  'https://images.unsplash.com/photo-1618366712010-f4ae9c647dcb?ixlib=rb-4.0.3&auto=format&fit=crop&w=1600&q=80'
];
const categoryIcons = {
  electronics: Monitor,
  fashion: Shirt,
  home: House,
  beauty: Sparkles,
  sports: Dumbbell,
  accessories: Gem
};

export default function HomePage() {
  const [slide, setSlide] = useState(0);
  const { data, isLoading, error } = useGetProductsQuery({ limit: 100, sort: 'featured' });
  const products = data?.products || [];
  const categories = [...new Set(products.map(product => product.category).filter(Boolean))];
  const recent = getRecentlyViewed().map(item => products.find(product => productMatches(item, product))).filter(Boolean);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const timer = window.setInterval(() => setSlide(current => (current + 1) % slides.length), 5000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <>
      <section className="hero" aria-label="Featured collections">
        {slides.map((image, index) => <article className="hero-slide" hidden={index !== slide} key={image}><img src={image} alt="" className="hero-image" /><div className="container"><div className="hero-content"><h1 className="hero-title">Everything You Need.<br />One Place.</h1><p className="hero-text">Discover a curated collection of premium electronics, fashion, and home goods designed to elevate your everyday life.</p><div className="hero-buttons"><Link to="/products" className="btn btn-primary">Shop Now</Link><a href="#featured" className="btn btn-outline">Explore Deals</a></div></div></div></article>)}
        <div className="hero-controls"><button type="button" className="hero-arrow" aria-label="Previous slide" onClick={() => setSlide((slide + slides.length - 1) % slides.length)}>‹</button>{slides.map((image, index) => <button type="button" key={image} className="hero-dot" aria-label={`Show slide ${index + 1}`} aria-current={index === slide} onClick={() => setSlide(index)} />)}<button type="button" className="hero-arrow" aria-label="Next slide" onClick={() => setSlide((slide + 1) % slides.length)}>›</button></div>
      </section>
      <section className="categories-section container"><div className="section-header"><h2>Shop by Category</h2><p>Explore our wide range of collections</p></div>{isLoading ? <p className="loading-state">Loading categories…</p> : error ? <p className="error-state" role="alert">{getApiErrorMessage(error)}</p> : <div className="categories-grid">{categories.map(category => {
        const CategoryIcon = categoryIcons[category.toLowerCase()] || Tag;
        return <Link to={`/products?category=${encodeURIComponent(category)}`} className="category-card" key={category}><span className="category-icon"><CategoryIcon aria-hidden="true" size={25} strokeWidth={1.7} /></span><h3>{category}</h3></Link>;
      })}</div>}</section>
      <section id="featured" className="featured-section"><div className="container"><div className="section-header"><h2>Featured Products</h2><p>Handpicked selection just for you</p></div>{isLoading ? <p className="loading-state">Loading products…</p> : error ? <p className="error-state" role="alert">{getApiErrorMessage(error)}</p> : products.length ? <div className="product-grid">{products.slice(0, 8).map(product => <ProductCard key={product.id} product={product} />)}</div> : <div className="empty-state"><p>No products are available yet.</p></div>}</div></section>
      {recent.length > 0 && <section className="recent-section container"><div className="section-header"><h2>Recently viewed</h2><p>Pick up where you left off</p></div><div className="product-grid">{recent.slice(0, 4).map(product => <ProductCard key={product.id} product={product} />)}</div></section>}
      <section className="container"><div className="promo-banner"><h2 className="promo-title">Up to 40% Off Selected Products</h2><p>End of season sale is live. Don't miss out on these amazing deals.</p><Link to="/products" className="btn btn-primary">Shop the Sale</Link></div></section>
    </>
  );
}
