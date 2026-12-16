import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { getCart, getWishlist } from '../utils/store';
import ThemeToggle from './ThemeToggle';

function Icon({ name }) {
  const paths = {
    search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
    heart: <path d="M20.8 8.8c0 5.2-8.8 11-8.8 11s-8.8-5.8-8.8-11a4.8 4.8 0 0 1 8.8-2.6 4.8 4.8 0 0 1 8.8 2.6Z" />,
    bag: <><path d="M5 8h14l1 13H4L5 8Z" /><path d="M9 9V6a3 3 0 0 1 6 0v3" /></>,
    user: <><circle cx="12" cy="8" r="3.5" /><path d="M5 21a7 7 0 0 1 14 0" /></>,
    close: <><path d="m6 6 12 12M18 6 6 18" /></>,
    menu: <><path d="M4 7h16M4 12h16M4 17h16" /></>
  };
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
}

function readUser() {
  try {
    return JSON.parse(localStorage.getItem('aura_user') || 'null');
  } catch {
    return null;
  }
}

export default function StoreHeader() {
  const [cartCount, setCartCount] = useState(() => getCart().reduce((sum, item) => sum + (Number(item.quantity) || 0), 0));
  const [wishlistCount, setWishlistCount] = useState(() => getWishlist().length);
  const [user, setUser] = useState(readUser);
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState('');
  const location = useLocation();
  const navigate = useNavigate();
  const accountRef = useRef(null);
  const searchRef = useRef(null);

  useEffect(() => {
    const updateCounts = () => {
      setCartCount(getCart().reduce((sum, item) => sum + (Number(item.quantity) || 0), 0));
      setWishlistCount(getWishlist().length);
    };
    const updateUser = () => setUser(readUser());
    window.addEventListener('aura:cart-updated', updateCounts);
    window.addEventListener('aura:wishlist-updated', updateCounts);
    window.addEventListener('aura:user-updated', updateUser);
    window.addEventListener('storage', updateUser);
    return () => {
      window.removeEventListener('aura:cart-updated', updateCounts);
      window.removeEventListener('aura:wishlist-updated', updateCounts);
      window.removeEventListener('aura:user-updated', updateUser);
      window.removeEventListener('storage', updateUser);
    };
  }, []);

  useEffect(() => {
    setMenuOpen(false);
    setAccountOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (searchOpen) searchRef.current?.focus();
  }, [searchOpen]);

  useEffect(() => {
    function dismiss(event) {
      if (event.type === 'mousedown' && accountRef.current && !accountRef.current.contains(event.target)) setAccountOpen(false);
      if (event.key === 'Escape') {
        setMenuOpen(false);
        setAccountOpen(false);
        setSearchOpen(false);
      }
    }
    document.addEventListener('mousedown', dismiss);
    document.addEventListener('keydown', dismiss);
    return () => {
      document.removeEventListener('mousedown', dismiss);
      document.removeEventListener('keydown', dismiss);
    };
  }, []);

  function submitSearch(event) {
    event.preventDefault();
    const query = search.trim();
    navigate(query ? `/products?search=${encodeURIComponent(query)}` : '/products');
    setSearchOpen(false);
  }

  function logout() {
    localStorage.removeItem('aura_user');
    setUser(null);
    setAccountOpen(false);
    window.dispatchEvent(new Event('aura:user-updated'));
    navigate('/');
  }

  const username = String(user?.username || user?.name || user?.email?.split('@')[0] || '').trim();
  const initial = username.trim().charAt(0).toUpperCase();
  const links = [['/', 'Home'], ['/products', 'Shop'], ['/about', 'About Us'], ['/contact', 'Contact Us']];

  return (
    <header className="header">
      <div className="container navbar">
        <Link to="/" className="brand" aria-label="Aura home">Aura.</Link>
        <nav className={`nav-links${menuOpen ? ' active' : ''}`} aria-label="Main navigation">
          {links.map(([href, label]) => <Link key={href} to={href} aria-current={location.pathname === href ? 'page' : undefined}>{label}</Link>)}
        </nav>
        <div className="nav-icons">
          <button className="icon-btn" type="button" aria-label={searchOpen ? 'Close search' : 'Search products'} aria-expanded={searchOpen} onClick={() => setSearchOpen(open => !open)}><Icon name={searchOpen ? 'close' : 'search'} /></button>
          <Link to="/wishlist" className="icon-btn" aria-label={`Wishlist, ${wishlistCount} items`}>
            <Icon name="heart" />{wishlistCount > 0 && <span className="wishlist-count">{wishlistCount}</span>}
          </Link>
          <Link to="/cart" className="icon-btn" aria-label={`Cart, ${cartCount} items`}>
            <Icon name="bag" />{cartCount > 0 && <span className="cart-count">{cartCount}</span>}
          </Link>
          <div className="account-menu" ref={accountRef}>
            <button className={`avatar-btn${initial ? '' : ' avatar-default'}`} type="button" aria-label="My account" aria-expanded={accountOpen} onClick={() => setAccountOpen(open => !open)}>
              {initial || <Icon name="user" />}
            </button>
            {accountOpen && <div className="account-dropdown">
              <span className="account-dropdown-heading">{username || 'Your account'}</span>
              <Link to="/account">My Account</Link>
              <Link to="/account/orders">My Orders</Link>
              <Link to="/wishlist">Wishlist{wishlistCount > 0 ? ` (${wishlistCount})` : ''}</Link>
              {user ? <button type="button" onClick={logout}>Logout</button> : <Link to="/login">Sign in</Link>}
            </div>}
          </div>
          <ThemeToggle className="icon-btn" />
          <button className="icon-btn mobile-menu-btn" type="button" aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'} aria-expanded={menuOpen} onClick={() => setMenuOpen(open => !open)}><Icon name={menuOpen ? 'close' : 'menu'} /></button>
        </div>
      </div>
      {searchOpen && <form className="header-search container" role="search" onSubmit={submitSearch}>
        <Icon name="search" />
        <input ref={searchRef} type="search" aria-label="Search products" placeholder="Search products..." value={search} onChange={event => setSearch(event.target.value)} />
        <button type="submit" className="btn btn-primary">Search</button>
      </form>}
      {menuOpen && <button className="mobile-nav-overlay" type="button" aria-label="Close navigation menu" onClick={() => setMenuOpen(false)} />}
    </header>
  );
}
