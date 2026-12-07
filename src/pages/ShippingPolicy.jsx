import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from './Footer';
import './ShippingPolicy.css';

export default function ShippingPolicy() {
  return (
    <>
      <Navbar />

      <section className="policy-page">
        <Link to="/" className="policy-back-link">
          <ArrowLeft size={15} />
          BACK TO STORE
        </Link>

        <h1>Delivery & Payment Policy</h1>
        <p className="policy-updated">
          VAYRA WEARS • Nationwide Dispatch across Pakistan
        </p>

        <div className="policy-block">
          <h2>1. Advance Delivery Charges (Partial COD)</h2>
          <p>
            All orders require an advance delivery fee of <strong>Rs. 250</strong>{' '}
            paid upfront via <strong>EasyPaisa</strong> to account{' '}
            <strong>03435339830</strong>. The remaining product balance is paid in
            cash upon delivery.
          </p>
        </div>

        <div className="policy-block">
          <h2>2. Order Confirmation & Dispatch</h2>
          <p>
            Orders remain in <strong>Pending</strong> status until your EasyPaisa
            Transaction ID or payment screenshot is verified by our team. Once
            verified, your order is marked <strong>Confirmed</strong> and prepared
            for courier dispatch.
          </p>
        </div>

        <div className="policy-block">
          <h2>3. Delivery Timelines</h2>
          <p>
            Standard delivery typically takes <strong>2 to 5 working days</strong>{' '}
            depending on your city and courier route. Remote areas or peak
            seasons may take slightly longer.
          </p>
        </div>

        <div className="policy-block">
          <h2>4. Size & Damaged Item Support</h2>
          <p>
            If you receive a damaged or incorrect item, contact us with your
            order number and unboxing photo so our team can assist promptly.
          </p>
        </div>
      </section>

      <Footer />
    </>
  );
}