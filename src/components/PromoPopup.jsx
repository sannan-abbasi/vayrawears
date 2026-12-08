
import { useEffect, useState } from 'react';
import './PromoPopup.css';

function PromoPopup() {
  const [isOpen, setIsOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const alreadySeen = sessionStorage.getItem('vayra_promo_seen');

    if (!alreadySeen) {
      const timer = setTimeout(() => {
        setIsOpen(true);
      }, 1800);

      return () => clearTimeout(timer);
    }
  }, []);

  const closePopup = () => {
    sessionStorage.setItem('vayra_promo_seen', 'true');
    setIsOpen(false);
  };

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText('VAYRA10');
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="promo-overlay" onClick={closePopup}>
      <div
        className="promo-popup"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          className="promo-close"
          onClick={closePopup}
          aria-label="Close popup"
        >
          &times;
        </button>

        <div className="promo-content">
          <span className="promo-eyebrow">
            A SPECIAL WELCOME GIFT
          </span>

          <div className="promo-divider">
            <span />
            <span className="promo-star">✦</span>
            <span />
          </div>

          <h2>
            A LITTLE
            <br />
            <span>LUXURY FOR YOU</span>
          </h2>

          <p className="promo-description">
            Make your first VAYRA experience even more special.
          </p>

          <div className="promo-discount">
            <span className="promo-percent">10%</span>
            <div>
              <strong>OFF</strong>
              <span>YOUR ORDER</span>
            </div>
          </div>

          <div className="promo-minimum">
            ON PURCHASES OF
            <strong>RS. 3,000 OR MORE</strong>
          </div>

          <p className="promo-code-heading">
            YOUR EXCLUSIVE WELCOME CODE
          </p>

          <div className="promo-code-row">
            <span>VAYRA10</span>
            <button onClick={copyCode}>
              {copied ? 'COPIED' : 'COPY CODE'}
            </button>
          </div>

          <p className="promo-code-note">
            Enter this code at checkout to enjoy your discount.
          </p>

          <button
            className="promo-claim-button"
            onClick={closePopup}
          >
            EXPLORE COLLECTION
            <span>→</span>
          </button>

          <span className="promo-footer-text">
            VAYRA WEARS · ELEGANCE IN EVERY DETAIL
          </span>
        </div>
      </div>
    </div>
  );
}

export default PromoPopup;
