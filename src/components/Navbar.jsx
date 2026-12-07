import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Heart, Menu, Search, ShoppingBag, X } from 'lucide-react';
import gsap from 'gsap';
import './Navbar.css';

function getStoredCount(key) {
  try {
    const raw = JSON.parse(localStorage.getItem(key) || '[]');
    if (!Array.isArray(raw)) return 0;
    return raw.reduce((total, item) => total + (Number(item?.qty) || 1), 0);
  } catch {
    return 0;
  }
}

export default function Navbar() {
  const navRef = useRef(null);
  const navigate = useNavigate();

  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [cartCount, setCartCount] = useState(() => getStoredCount('vayra-cart'));
  const [wishlistCount, setWishlistCount] = useState(() =>
    getStoredCount('vayra-wishlist')
  );

  useEffect(() => {
    const syncCounts = () => {
      setCartCount(getStoredCount('vayra-cart'));
      setWishlistCount(getStoredCount('vayra-wishlist'));
    };

    window.addEventListener('storage', syncCounts);
    window.addEventListener('vayra-counts-updated', syncCounts);

    return () => {
      window.removeEventListener('storage', syncCounts);
      window.removeEventListener('vayra-counts-updated', syncCounts);
    };
  }, []);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from('.lux-nav-stagger', {
        y: -12,
        opacity: 0,
        duration: 0.75,
        stagger: 0.08,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });
    }, navRef);

    return () => ctx.revert();
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    setSearchOpen(false);
    setMenuOpen(false);
    navigate(trimmed ? `/?search=${encodeURIComponent(trimmed)}` : '/');
  };

  const navItems = [
    { label: 'NEW IN', to: '/?sort=featured' },
    { label: 'SHAWLS', to: '/?category=SHAWLS' },
    { label: 'COATS & JACKETS', to: '/?category=COATS' },
    { label: 'HOODIES', to: '/?category=HOODIES' },
    { label: 'DELIVERY POLICY', to: '/shipping-policy' },
  ];

  return (
    <header ref={navRef} className="lux-navbar-wrap">
      <div className="lux-navbar">
        <div className="lux-nav-left">
          <button
            type="button"
            className="lux-icon-btn lux-mobile-toggle lux-nav-stagger"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label="Toggle menu"
          >
            {menuOpen ? <X size={19} /> : <Menu size={19} />}
          </button>

          <nav className="lux-nav-links" aria-label="Primary navigation">
            {navItems.map((item) => (
              <NavLink
                key={item.label}
                to={item.to}
                className="lux-nav-link lux-nav-stagger"
                onClick={() => setMenuOpen(false)}
              >
                <span className="lux-word-track">
                  <span className="lux-word-primary">{item.label}</span>
                  <span className="lux-word-hover" aria-hidden="true">
                    {item.label}
                  </span>
                </span>
              </NavLink>
            ))}
          </nav>
        </div>

        <Link
          to="/"
          className="lux-brand-logo lux-nav-stagger"
          onClick={() => setMenuOpen(false)}
        >
          VAYRA WEARS
        </Link>

        <div className="lux-nav-right">
          <button
            type="button"
            className="lux-icon-btn lux-nav-stagger"
            onClick={() => setSearchOpen((prev) => !prev)}
            aria-label="Search collection"
          >
            <Search size={17} strokeWidth={1.6} />
          </button>

          <Link
            to="/wishlist"
            className="lux-icon-btn lux-nav-stagger"
            aria-label="Saved pieces"
          >
            <Heart size={17} strokeWidth={1.6} />
            {wishlistCount > 0 && (
              <span className="lux-badge">{wishlistCount}</span>
            )}
          </Link>

          <Link
            to="/cart"
            className="lux-icon-btn lux-nav-stagger"
            aria-label="Shopping bag"
          >
            <ShoppingBag size={17} strokeWidth={1.6} />
            {cartCount > 0 && <span className="lux-badge">{cartCount}</span>}
          </Link>
        </div>
      </div>

      {searchOpen && (
        <form className="lux-search-bar" onSubmit={handleSearchSubmit}>
          <Search size={16} strokeWidth={1.6} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search coats, shawls, hoodies..."
            autoFocus
          />
          <button type="submit" className="lux-search-submit">
            SEARCH
          </button>
          <button
            type="button"
            className="lux-icon-btn"
            onClick={() => setSearchOpen(false)}
            aria-label="Close search"
          >
            <X size={16} />
          </button>
        </form>
      )}

      {menuOpen && (
        <div className="lux-mobile-drawer">
          {navItems.map((item) => (
            <Link
              key={item.label}
              to={item.to}
              className="lux-mobile-link"
              onClick={() => setMenuOpen(false)}
            >
              {item.label}
            </Link>
          ))}
          <Link
            to="/wishlist"
            className="lux-mobile-link"
            onClick={() => setMenuOpen(false)}
          >
            SAVED PIECES ({wishlistCount})
          </Link>
          <Link
            to="/checkout"
            className="lux-mobile-link"
            onClick={() => setMenuOpen(false)}
          >
            CHECKOUT
          </Link>
        </div>
      )}
    </header>
  );
}