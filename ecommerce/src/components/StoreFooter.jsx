import { Link } from 'react-router-dom';
import { socialLinks } from '../config/storefront';

const pages = [
  ['/faq', 'FAQ'],
  ['/shipping-policy', 'Shipping Policy'],
  ['/return-policy', 'Return Policy'],
  ['/privacy-policy', 'Privacy Policy'],
  ['/terms-and-conditions', 'Terms and Conditions']
];

export default function StoreFooter() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-col footer-brand-col">
            <Link to="/" className="brand">Aura.</Link>
            <p>A considered collection for the things that make everyday life feel a little more your own.</p>
          </div>
          <div className="footer-col">
            <h4>Explore</h4>
            <ul>
              <li><Link to="/">Home</Link></li>
              <li><Link to="/products">Shop</Link></li>
              <li><Link to="/about">About Us</Link></li>
              <li><Link to="/contact">Contact Us</Link></li>
            </ul>
          </div>
          <div className="footer-col">
            <h4>Information</h4>
            <ul>{pages.map(([href, label]) => <li key={href}><Link to={href}>{label}</Link></li>)}</ul>
          </div>
          <div className="footer-col">
            <h4>Follow Aura</h4>
            <ul>{socialLinks.map(link => <li key={link.label}>
              <a href={link.href} target="_blank" rel="noopener noreferrer">
                {link.label === 'Instagram' && <svg className="social-link-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r=".7" fill="currentColor" /></svg>}{link.label}{!link.configured && ' (configure account)'}
              </a>
            </li>)}</ul>
          </div>
        </div>
        <div className="footer-bottom"><p>&copy; {new Date().getFullYear()} Aura. All rights reserved.</p></div>
      </div>
    </footer>
  );
}
