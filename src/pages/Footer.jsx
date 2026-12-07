import { Link } from 'react-router-dom';
import './Footer.css';

export function Footer() {
  return (
    <footer className="luxury-footer">
      <div className="luxury-footer-top">
        <div className="luxury-footer-brand-col">
          <span className="luxury-footer-logo">VAYRA WEARS</span>
          <p className="luxury-footer-tagline">
            Editorial coats, shawls, and refined everyday layers designed with
            quiet confidence.
          </p>
        </div>

        <div className="luxury-footer-col">
          <h4>BOUTIQUE</h4>
          <Link to="/">Collection</Link>
          <Link to="/wishlist">Saved Pieces</Link>
          <Link to="/cart">Shopping Bag</Link>
          <Link to="/checkout">Checkout</Link>
        </div>

        <div className="luxury-footer-col">
          <h4>CLIENT CARE</h4>
          <Link to="/shipping-policy">Delivery & Policy</Link>
          <span>EasyPaisa: 03435339830</span>
          <span>Advance Delivery: Rs. 250</span>
        </div>
      </div>

      <div className="luxury-footer-bottom">
        <span>© {new Date().getFullYear()} VAYRA WEARS. ALL RIGHTS RESERVED.</span>
        <span>CRAFTED IN PAKISTAN</span>
      </div>
    </footer>
  );
}

export default Footer;