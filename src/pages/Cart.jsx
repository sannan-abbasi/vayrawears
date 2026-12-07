import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Minus, Plus, Trash2, ShoppingBag } from 'lucide-react';
import Navbar from '../components/Navbar';
import './Cart.css';

function readCart() {
  try {
    return JSON.parse(localStorage.getItem('vayra-cart') || '[]');
  } catch {
    return [];
  }
}

export default function Cart() {
  const navigate = useNavigate();
  const [items, setItems] = useState(readCart);

  useEffect(() => {
    const syncCart = () => setItems(readCart());
    window.addEventListener('storage', syncCart);
    return () => window.removeEventListener('storage', syncCart);
  }, []);

  function saveCart(nextItems) {
    setItems(nextItems);
    localStorage.setItem('vayra-cart', JSON.stringify(nextItems));
    window.dispatchEvent(new Event('storage'));
  }

  function updateQuantity(index, delta) {
    const next = items.map((item, idx) => {
      if (idx !== index) return item;
      const nextQty = Math.max(1, (Number(item.quantity) || 1) + delta);
      return { ...item, quantity: nextQty };
    });
    saveCart(next);
  }

  function removeItem(index) {
    const next = items.filter((_, idx) => idx !== index);
    saveCart(next);
  }

  function clearCart() {
    saveCart([]);
  }

  const subtotal = items.reduce(
    (sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 1),
    0
  );

  // Free shipping over Rs. 5,000, otherwise Rs. 250 flat rate (adjust anytime)
  const shippingFee = items.length === 0 ? 0 : subtotal >= 5000 ? 0 : 250;
  const total = subtotal + shippingFee;

  return (
    <>
      <Navbar />

      <section className="cart-page">
        <div className="cart-header">
          <Link to="/" className="cart-back-link">
            <ArrowLeft size={15} />
            CONTINUE SHOPPING
          </Link>

          <div className="cart-title-row">
            <div>
              <h1>Shopping Bag</h1>
              <p>
                {items.length === 0
                  ? 'Your bag is currently empty.'
                  : `${items.reduce((s, i) => s + (Number(i.quantity) || 1), 0)} item(s) in your bag`}
              </p>
            </div>

            {items.length > 0 && (
              <button
                type="button"
                className="clear-cart-btn"
                onClick={clearCart}
              >
                Clear Bag
              </button>
            )}
          </div>
        </div>

        {items.length === 0 ? (
          <div className="cart-empty-state">
            <ShoppingBag size={40} strokeWidth={1.4} />
            <h2>Your shopping bag is empty</h2>
            <p>Explore our latest shawls, coats, and winter essentials.</p>
            <Link to="/" className="cart-primary-btn">
              EXPLORE COLLECTION
            </Link>
          </div>
        ) : (
          <div className="cart-layout">
            {/* Left: Cart Items */}
            <div className="cart-items-list">
              {items.map((item, index) => {
                const lineTotal =
                  Number(item.price || 0) * Number(item.quantity || 1);

                return (
                  <div
                    className="cart-item-card"
                    key={`${item.id}-${item.size}-${item.color}-${index}`}
                  >
                    <Link
                      to={`/product/${item.id}`}
                      className="cart-item-image"
                    >
                      {item.image ? (
                        <img src={item.image} alt={item.name} />
                      ) : (
                        <div className="cart-no-image">VAYRA</div>
                      )}
                    </Link>

                    <div className="cart-item-details">
                      <div className="cart-item-top">
                        <div>
                          {item.category && (
                            <span className="cart-item-category">
                              {item.category}
                            </span>
                          )}
                          <Link
                            to={`/product/${item.id}`}
                            className="cart-item-name"
                          >
                            {item.name}
                          </Link>
                        </div>

                        <button
                          type="button"
                          className="cart-remove-btn"
                          onClick={() => removeItem(index)}
                          aria-label="Remove item"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>

                      <div className="cart-item-meta">
                        {item.size && <span>Size: {item.size}</span>}
                        {item.color && <span>Color: {item.color}</span>}
                      </div>

                      <div className="cart-item-bottom">
                        <div className="cart-qty-control">
                          <button
                            type="button"
                            onClick={() => updateQuantity(index, -1)}
                            aria-label="Decrease quantity"
                          >
                            <Minus size={13} />
                          </button>
                          <span>{item.quantity}</span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(index, 1)}
                            aria-label="Increase quantity"
                          >
                            <Plus size={13} />
                          </button>
                        </div>

                        <div className="cart-item-prices">
                          <span className="cart-line-total">
                            Rs. {lineTotal.toLocaleString('en-PK')}
                          </span>
                          {Number(item.quantity) > 1 && (
                            <small>
                              Rs. {Number(item.price).toLocaleString('en-PK')}{' '}
                              each
                            </small>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Right: Order Summary */}
            <aside className="cart-summary-card">
              <h2>Order Summary</h2>

              <div className="summary-row">
                <span>Subtotal</span>
                <span>Rs. {subtotal.toLocaleString('en-PK')}</span>
              </div>

              <div className="summary-row">
                <span>Shipping</span>
                <span>
                  {shippingFee === 0
                    ? 'FREE'
                    : `Rs. ${shippingFee.toLocaleString('en-PK')}`}
                </span>
              </div>

              {shippingFee > 0 && (
                <p className="shipping-note">
                  Add Rs. {(5000 - subtotal).toLocaleString('en-PK')} more for
                  free delivery.
                </p>
              )}

              <div className="summary-divider" />

              <div className="summary-row summary-total">
                <span>Total</span>
                <span>Rs. {total.toLocaleString('en-PK')}</span>
              </div>

              <button
                type="button"
                className="cart-primary-btn full-width"
                onClick={() => navigate('/checkout')}
              >
                PROCEED TO CHECKOUT
              </button>

              <p className="cod-badge">Cash on Delivery available nationwide</p>
            </aside>
          </div>
        )}
      </section>
    </>
  );
}