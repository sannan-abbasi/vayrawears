import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Heart, Trash2 } from 'lucide-react';
import Navbar from '../components/Navbar';
import './Wishlist.css';

function readWishlist() {
  try {
    return JSON.parse(localStorage.getItem('vayra-wishlist') || '[]');
  } catch {
    return [];
  }
}

export default function Wishlist() {
  const [items, setItems] = useState(readWishlist);

  useEffect(() => {
    const syncWishlist = () => setItems(readWishlist());
    window.addEventListener('storage', syncWishlist);
    return () => window.removeEventListener('storage', syncWishlist);
  }, []);

  function removeItem(id) {
    const next = items.filter((item) => item.id !== id);
    setItems(next);
    localStorage.setItem('vayra-wishlist', JSON.stringify(next));
    window.dispatchEvent(new Event('storage'));
  }

  return (
    <>
      <Navbar />

      <section className="wishlist-page">
        <Link to="/" className="wishlist-back-link">
          <ArrowLeft size={15} />
          BACK TO SHOP
        </Link>

        <div className="wishlist-header">
          <h1>Saved Items</h1>
          <p>
            {items.length === 0
              ? 'No saved products yet.'
              : `${items.length} saved item(s)`}
          </p>
        </div>

        {items.length === 0 ? (
          <div className="wishlist-empty">
            <Heart size={38} strokeWidth={1.4} />
            <h2>Your wishlist is empty</h2>
            <p>Save your favorite shawls, coats, and essentials to revisit later.</p>
            <Link to="/" className="wishlist-primary-btn">
              EXPLORE COLLECTION
            </Link>
          </div>
        ) : (
          <div className="wishlist-grid">
            {items.map((item) => (
              <article className="wishlist-card" key={item.id}>
                <Link to={`/product/${item.id}`} className="wishlist-img-box">
                  {item.image ? (
                    <img src={item.image} alt={item.name} loading="lazy" />
                  ) : (
                    <div className="wishlist-no-img">VAYRA WEARS</div>
                  )}
                </Link>

                <div className="wishlist-body">
                  {item.category && (
                    <span className="wishlist-category">{item.category}</span>
                  )}
                  <Link to={`/product/${item.id}`} className="wishlist-title">
                    {item.name}
                  </Link>
                  <strong className="wishlist-price">
                    Rs. {Number(item.price || 0).toLocaleString('en-PK')}
                  </strong>

                  <div className="wishlist-actions">
                    <Link
                      to={`/product/${item.id}`}
                      className="wishlist-select-btn"
                    >
                      SELECT SIZE
                    </Link>

                    <button
                      type="button"
                      className="wishlist-remove-btn"
                      onClick={() => removeItem(item.id)}
                      aria-label="Remove from wishlist"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </>
  );
}