
import { Link } from 'react-router-dom';
import './Footer.css';

// =====================================
// SOCIAL MEDIA ICONS
// =====================================

function InstagramIcon() {
  return (
    <svg viewBox="0 0 24 24" width="21" height="21"
      fill="none" stroke="currentColor" strokeWidth="1.7">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1"
        fill="currentColor" stroke="none" />
    </svg>
  );
}

function FacebookIcon() {
  return (
    <svg viewBox="0 0 24 24" width="21" height="21"
      fill="currentColor">
      <path d="M13.5 21v-8.2h2.8l.4-3.2h-3.2V7.5
      c0-.9.3-1.6 1.6-1.6h1.7V3.1
      c-.3 0-1.3-.1-2.5-.1
      -2.5 0-4.2 1.5-4.2 4.3v2.3H7.3v3.2h2.8V21z" />
    </svg>
  );
}

function TikTokIcon() {
  return (
    <svg viewBox="0 0 24 24" width="21" height="21"
      fill="currentColor">
      <path d="M19.6 7.2a5.8 5.8 0 0 1-3.5-1.2v8.2
      a5.5 5.5 0 1 1-5.5-5.5c.4 0 .8 0 1.2.1v3
      a2.6 2.6 0 1 0 1.4 2.4V2h3
      a5.8 5.8 0 0 0 3.4 5.2z" />
    </svg>
  );
}

// =====================================
// CUSTOM FOOTER ICONS
// =====================================

function TruckIcon() {
  return (
    <svg viewBox="0 0 24 24" width="27" height="27"
      fill="none" stroke="currentColor" strokeWidth="1.5"
      strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 6h11v12H3z" />
      <path d="M14 10h4l3 4v4h-7z" />
      <circle cx="7.5" cy="18" r="2" />
      <circle cx="17.5" cy="18" r="2" />
    </svg>
  );
}

function WalletIcon() {
  return (
    <svg viewBox="0 0 24 24" width="27" height="27"
      fill="none" stroke="currentColor" strokeWidth="1.5"
      strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="5" width="18" height="15" rx="2" />
      <path d="M3 9h18" />
      <path d="M16 14h2" />
    </svg>
  );
}

function ShieldIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18"
      fill="none" stroke="currentColor" strokeWidth="1.5"
      strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}

function WhatsAppIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20"
      fill="none" stroke="currentColor" strokeWidth="1.6"
      strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 11.5a8 8 0 0 1-11.8 7L4 20l1.5-4.2
      A8 8 0 1 1 20 11.5z" />
      <path d="M9 8.5c.4 2.3 2.2 4.1 4.5 4.5" />
    </svg>
  );
}

function StarIcon() {
  return (
    <svg viewBox="0 0 24 24" width="27" height="27"
      fill="none" stroke="currentColor" strokeWidth="1.5"
      strokeLinejoin="round">
      <path d="m12 2 3 6.5 7 1-5 5 1.2 7-6.2-3.5L5.8 21
      7 14.5l-5-5 7-1z" />
    </svg>
  );
}

// =====================================
// BRAND INFORMATION
// =====================================

const WHATSAPP_NUMBER = '923435339830';

const socialLinks = [
  {
    name: 'Instagram',
    url: 'https://www.instagram.com/vayra_wears/',
    icon: InstagramIcon,
  },
  {
    name: 'Facebook',
    url: 'https://www.facebook.com/share/1ELUE7ybv9/',
    icon: FacebookIcon,
  },
  {
    name: 'TikTok',
    url: 'https://www.tiktok.com/@vayra_wear?_r=1&_t=ZS-9C3hgFwfdjO',
    icon: TikTokIcon,
  },
];

// =====================================
// FOOTER COMPONENT
// =====================================

function Footer() {
  return (
    <footer className="luxury-footer">

      {/* TOP FOOTER */}
      <div className="luxury-footer-top">

        {/* BRAND */}
        <div className="luxury-footer-brand-col">

          <Link to="/" className="luxury-footer-logo">
            VAYRA WEARS
          </Link>

          <span className="footer-brand-subtitle">
            TIMELESS STYLE. REFINED ELEGANCE.
          </span>

          <p className="luxury-footer-tagline">
            Editorial coats, shawls, and refined everyday layers
            designed with quiet confidence.
          </p>

          <div className="footer-socials">
            {socialLinks.map(({ name, url, icon: Icon }) => (
              <a
                key={name}
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Visit VAYRA WEARS on ${name}`}
                className="footer-social-link"
              >
                <Icon />
              </a>
            ))}
          </div>

        </div>

        {/* BOUTIQUE */}
        <div className="luxury-footer-col">

          <h4>BOUTIQUE</h4>

          <Link to="/">Collection</Link>
          <Link to="/wishlist">Saved Pieces</Link>
          <Link to="/cart">Shopping Bag</Link>
          <Link to="/checkout">Checkout</Link>

        </div>

        {/* CUSTOMER CARE */}
        <div className="luxury-footer-col">

          <h4>CLIENT CARE</h4>

          <Link to="/shipping-policy">
            Delivery & Policy
          </Link>

          <a
            href={`https://wa.me/${WHATSAPP_NUMBER}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            WhatsApp Support
          </a>

          <a href={`https://wa.me/${WHATSAPP_NUMBER}`}>
            EasyPaisa: +92 343 5339830
          </a>

          <span>Advance Delivery: Rs. 250</span>

        </div>

        {/* CONTACT / BRAND NOTE */}
        <div className="luxury-footer-col footer-about-col">

          <h4>THE VAYRA EXPERIENCE</h4>

          <p>
            Discover carefully selected winter essentials
            made to bring elegance and comfort into
            your everyday wardrobe.
          </p>

          <div className="footer-payment-note">
            <ShieldIcon />
            <span>Convenient payment options</span>
          </div>

        </div>

      </div>

      {/* PAYMENT METHODS */}
      <div className="footer-payment-section">

        <h4>WE ACCEPT</h4>

        <div className="payment-badges">

          {/* EASYPAISA */}
          <div className="payment-badge easypaisa-badge">
            <span className="easypaisa-symbol">e</span>
            <span>easypaisa</span>
          </div>

          {/* CASH ON DELIVERY */}
          <div className="payment-badge cod-badge">
            <TruckIcon />
            <span>
              <strong>CASH ON DELIVERY</strong>
              <small>PAY WHEN IT ARRIVES</small>
            </span>
          </div>

        </div>

        <p className="payment-caption">
          Simple and convenient ways to complete your order
        </p>

      </div>

      {/* CUSTOMER TRUST */}
      <div className="footer-trust-section">

        <h3>THE VAYRA PROMISE</h3>

        <div className="footer-trust-grid">

          <div className="footer-trust-item">
            <TruckIcon />
            <strong>Nationwide Delivery</strong>
            <span>Across Pakistan</span>
          </div>

          <div className="footer-trust-item">
            <WalletIcon />
            <strong>Cash on Delivery</strong>
            <span>Pay upon arrival</span>
          </div>

          <div className="footer-trust-item">
            <WhatsAppIcon />
            <strong>Customer Assistance</strong>
            <span>We're here to help</span>
          </div>

          <div className="footer-trust-item">
            <StarIcon />
            <strong>Curated Collections</strong>
            <span>Refined everyday style</span>
          </div>

        </div>

      </div>

      {/* BOTTOM FOOTER */}
      <div className="luxury-footer-bottom">

        <span>
          © {new Date().getFullYear()} VAYRA WEARS.
          ALL RIGHTS RESERVED.
        </span>

        <span>CRAFTED IN PAKISTAN</span>

      </div>

    </footer>
  );
}

export default Footer;
