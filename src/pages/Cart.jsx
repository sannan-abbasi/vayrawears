
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Minus,
  Plus,
  Trash2,
  ShoppingBag,
  Tag,
  X,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import './Cart.css';

function readCart() {
  try {
    return JSON.parse(localStorage.getItem('vayra-cart') || '[]');
  } catch {
    return [];
  }
}

function readCoupon() {
  return localStorage.getItem('vayra-coupon') || '';
}

export default function Cart() {
  const navigate = useNavigate();

  const [items, setItems] = useState(readCart);
  const [couponInput, setCouponInput] = useState(readCoupon);
  const [appliedCoupon, setAppliedCoupon] = useState(readCoupon);
  const [couponMessage, setCouponMessage] = useState('');

  useEffect(() => {
    const syncCart = () => {
      setItems(readCart());
      setAppliedCoupon(readCoupon());
      setCouponInput(readCoupon());
    };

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

      const nextQty = Math.max(
        1,
        (Number(item.quantity) || 1) + delta
      );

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
    removeCoupon();
  }

  const subtotal = items.reduce(
    (sum, item) =>
      sum +
      Number(item.price || 0) *
        Number(item.quantity || 1),
    0
  );

  // Coupon eligibility
  const minimumPurchase = 3000;
  const couponEligible = subtotal >= minimumPurchase;

  const isCouponApplied =
    appliedCoupon === 'VAYRA10' && couponEligible;

  const discount = isCouponApplied
    ? Math.round(subtotal * 0.10)
    : 0;

  // Shipping calculation
  const shippingFee =
    items.length === 0
      ? 0
      : subtotal >= 5000
        ? 0
        : 250;

  const total = subtotal - discount + shippingFee;

  function applyCoupon() {
    const code = couponInput.trim().toUpperCase();

    if (!code) {
      setCouponMessage('Please enter a coupon code.');
      return;
    }

    if (code !== 'VAYRA10') {
      setCouponMessage('Invalid coupon code. Please try again.');
      return;
    }

    if (!couponEligible) {
      setCouponMessage(
        `Add Rs. ${(minimumPurchase - subtotal).toLocaleString('en-PK')} more to use this coupon.`
      );
      return;
    }

    localStorage.setItem('vayra-coupon', code);
    setAppliedCoupon(code);
    setCouponInput(code);
    setCouponMessage('Congratulations! 10% discount applied.');
  }

  function removeCoupon() {
    localStorage.removeItem('vayra-coupon');
    setAppliedCoupon('');
    setCouponInput('');
    setCouponMessage('Coupon removed.');
  }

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
                  : `${items.reduce(
                      (s, i) =>
                        s + (Number(i.quantity) || 1),
                      0
                    )} item(s) in your bag`}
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
            <p>
              Explore our latest shawls, coats, and winter essentials.
            </p>
            <Link to="/" className="cart-primary-btn">
              EXPLORE COLLECTION
            </Link>
          </div>
        ) : (
          <div className="cart-layout">

            {/* Cart Items */}
            <div className="cart-items-list">
              {items.map((item, index) => {
                const lineTotal =
                  Number(item.price || 0) *
                  Number(item.quantity || 1);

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
                        <img
                          src={item.image}
                          alt={item.name}
                        />
                      ) : (
                        <div className="cart-no-image">
                          VAYRA
                        </div>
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
                        {item.size && (
                          <span>Size: {item.size}</span>
                        )}
                        {item.color && (
                          <span>Color: {item.color}</span>
                        )}
                      </div>

                      <div className="cart-item-bottom">
                        <div className="cart-qty-control">
                          <button
                            type="button"
                            onClick={() =>
                              updateQuantity(index, -1)
                            }
                            aria-label="Decrease quantity"
                          >
                            <Minus size={13} />
                          </button>

                          <span>{item.quantity}</span>

                          <button
                            type="button"
                            onClick={() =>
                              updateQuantity(index, 1)
                            }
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
                              Rs. {Number(item.price).toLocaleString('en-PK')} each
                            </small>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Order Summary */}
            <aside className="cart-summary-card">
              <h2>Order Summary</h2>

              <div className="summary-row">
                <span>Subtotal</span>
                <span>
                  Rs. {subtotal.toLocaleString('en-PK')}
                </span>
              </div>

              {/* Coupon Section */}
              <div className="cart-coupon-section">
                <h3>
                  <Tag size={16} />
                  PROMO CODE
                </h3>

                {isCouponApplied ? (
                  <div className="cart-coupon-applied">
                    <div>
                      <strong>VAYRA10</strong>
                      <span>10% discount applied</span>
                    </div>

                    <button
                      type="button"
                      onClick={removeCoupon}
                      aria-label="Remove coupon"
                    >
                      <X size={17} />
                    </button>
                  </div>
                ) : (
                  <div className="cart-coupon-input">
                    <input
                      type="text"
                      placeholder="Enter coupon code"
                      value={couponInput}
                      onChange={(e) => {
                        setCouponInput(e.target.value);
                        setCouponMessage('');
                      }}
                    />

                    <button
                      type="button"
                      onClick={applyCoupon}
                    >
                      APPLY
                    </button>
                  </div>
                )}

                {couponMessage && (
                  <p
                    className={`cart-coupon-message ${
                      isCouponApplied
                        ? 'success'
                        : 'error'
                    }`}
                  >
                    {couponMessage}
                  </p>
                )}

                {!couponEligible && !isCouponApplied && (
                  <p className="cart-coupon-hint">
                    Get 10% off with VAYRA10 on purchases
                    of Rs. 3,000 or more.
                  </p>
                )}

                {appliedCoupon === 'VAYRA10' &&
                  !couponEligible && (
                    <p className="cart-coupon-message error">
                      Your subtotal is below Rs. 3,000.
                      Add more products to activate your coupon.
                    </p>
                  )}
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
                  Add Rs.{' '}
                  {(5000 - subtotal).toLocaleString('en-PK')}{' '}
                  more for free delivery.
                </p>
              )}

              {discount > 0 && (
                <div className="summary-row cart-discount-row">
                  <span>Discount (VAYRA10)</span>
                  <span>
                    - Rs. {discount.toLocaleString('en-PK')}
                  </span>
                </div>
              )}

              <div className="summary-divider" />

              <div className="summary-row summary-total">
                <span>Total</span>
                <span>
                  Rs. {total.toLocaleString('en-PK')}
                </span>
              </div>

              <button
                type="button"
                className="cart-primary-btn full-width"
                onClick={() => navigate('/checkout')}
              >
                PROCEED TO CHECKOUT
              </button>

              <p className="cod-badge">
                Cash on Delivery available nationwide
              </p>
            </aside>
          </div>
        )}
      </section>
    </>
  );
}
