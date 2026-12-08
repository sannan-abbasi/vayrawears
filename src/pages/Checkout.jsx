
import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Copy,
  Check,
  ShoppingBag,
  Tag,
} from 'lucide-react';

import Navbar from '../components/Navbar';
import { supabase } from '../lib/supabase';
import './Checkout.css';

const EASYPAISA_ACCOUNT = {
  method: 'EasyPaisa',
  number: '03435339830',
  title: 'VAYRA WEARS',
};

const DELIVERY_FEE = 250;
const COUPON_CODE = 'VAYRA10';
const COUPON_MINIMUM = 3000;
const COUPON_PERCENTAGE = 10;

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

function generateOrderNumber() {
  const now = new Date();

  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');

  const rand = Math.floor(1000 + Math.random() * 9000);

  return `VY-${y}${m}${d}-${rand}`;
}

export default function Checkout() {
  const [items, setItems] = useState(readCart);

  const [submitting, setSubmitting] = useState(false);
  const [completedOrder, setCompletedOrder] = useState(null);
  const [copied, setCopied] = useState(false);

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [city, setCity] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [notes, setNotes] = useState('');

  const [paymentReference, setPaymentReference] = useState('');
  const [proofFile, setProofFile] = useState(null);
  const [acceptedPolicy, setAcceptedPolicy] = useState(false);

  // Calculate product subtotal
  const subtotal = items.reduce(
    (sum, item) =>
      sum +
      Number(item.price || 0) *
        Number(item.quantity || 1),
    0
  );

  // Validate coupon
  const savedCoupon = readCoupon().trim().toUpperCase();

  const couponValid =
    savedCoupon === COUPON_CODE &&
    subtotal >= COUPON_MINIMUM;

  // Calculate discount
  const discount = couponValid
    ? Math.round(subtotal * (COUPON_PERCENTAGE / 100))
    : 0;

  // Calculate final amounts
  const discountedSubtotal = subtotal - discount;

  const shippingFee =
    items.length === 0 ? 0 : DELIVERY_FEE;

  const total = discountedSubtotal + shippingFee;

  // Delivery fee is paid in advance.
  // Remaining discounted product amount is paid through COD.
  const codRemaining = discountedSubtotal;

  function copyEasyPaisaNumber() {
    navigator.clipboard
      .writeText(EASYPAISA_ACCOUNT.number)
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      })
      .catch(() => {
        alert('Unable to copy number. Please copy it manually.');
      });
  }

  async function uploadPaymentProof(file, orderNumber) {
    const extension = file.name.split('.').pop();

    const filePath = `payment-proofs/${orderNumber}-${Date.now()}.${extension}`;

    const { error } = await supabase.storage
      .from('product-images')
      .upload(filePath, file);

    if (error) throw error;

    const { data } = supabase.storage
      .from('product-images')
      .getPublicUrl(filePath);

    return data.publicUrl;
  }

  async function decrementVariantStock(cartItems) {
    for (const item of cartItems) {
      if (!item.variantId) continue;

      const { data: variantRow, error: fetchErr } =
        await supabase
          .from('product_sizes')
          .select('stock')
          .eq('id', item.variantId)
          .single();

      if (!fetchErr && variantRow) {
        const nextStock = Math.max(
          0,
          (Number(variantRow.stock) || 0) -
            (Number(item.quantity) || 1)
        );

        const { error } = await supabase
          .from('product_sizes')
          .update({ stock: nextStock })
          .eq('id', item.variantId);

        if (error) {
          console.error('Stock update error:', error);
        }
      }
    }
  }

  async function handlePlaceOrder(e) {
    e.preventDefault();

    if (items.length === 0) {
      alert('Your shopping bag is empty.');
      return;
    }

    // Re-read cart and coupon before placing order.
    // This prevents checkout from using stale cart values.
    const latestItems = readCart();
    const latestSubtotal = latestItems.reduce(
      (sum, item) =>
        sum +
        Number(item.price || 0) *
          Number(item.quantity || 1),
      0
    );

    const latestCoupon = readCoupon().trim().toUpperCase();

    if (latestCoupon && latestCoupon !== COUPON_CODE) {
      alert('Invalid coupon code. Please return to your cart.');
      return;
    }

    if (
      latestCoupon === COUPON_CODE &&
      latestSubtotal < COUPON_MINIMUM
    ) {
      alert(
        'VAYRA10 requires a minimum purchase of Rs. 3,000. Please return to your cart.'
      );
      return;
    }

    if (
      !customerName.trim() ||
      !customerPhone.trim() ||
      !city.trim() ||
      !shippingAddress.trim()
    ) {
      alert('Please fill in all required shipping fields.');
      return;
    }

    if (!proofFile && !paymentReference.trim()) {
      alert(
        'Please upload your EasyPaisa delivery fee screenshot or enter your Transaction ID.'
      );
      return;
    }

    if (!acceptedPolicy) {
      alert(
        'Please accept the Advance Delivery Charges Policy to continue.'
      );
      return;
    }

    // Calculate using the latest cart values
    const orderSubtotal = latestSubtotal;

    const orderDiscount =
      latestCoupon === COUPON_CODE &&
      orderSubtotal >= COUPON_MINIMUM
        ? Math.round(orderSubtotal * (COUPON_PERCENTAGE / 100))
        : 0;

    const orderShippingFee = DELIVERY_FEE;
    const orderCodRemaining = orderSubtotal - orderDiscount;
    const orderTotal = orderCodRemaining + orderShippingFee;

    setSubmitting(true);

    try {
      const orderNumber = generateOrderNumber();

      let proofUrl = null;

      if (proofFile) {
        proofUrl = await uploadPaymentProof(
          proofFile,
          orderNumber
        );
      }

      // Save order in Supabase
      const { data: orderData, error: orderError } =
        await supabase
          .from('orders')
          .insert({
            order_number: orderNumber,

            customer_name: customerName.trim(),
            customer_phone: customerPhone.trim(),
            customer_email: customerEmail.trim() || null,

            city: city.trim(),
            shipping_address: shippingAddress.trim(),
            notes: notes.trim() || null,

            subtotal: orderSubtotal,
            coupon_code: orderDiscount > 0 ? COUPON_CODE : null,
            discount_amount: orderDiscount,

            shipping_fee: orderShippingFee,
            total: orderTotal,

            advance_paid_amount: orderShippingFee,
            cod_remaining_amount: orderCodRemaining,

            payment_method: 'EasyPaisa + COD',
            payment_reference:
              paymentReference.trim() || null,
            payment_proof_url: proofUrl,

            status: 'pending',
          })
          .select(
            'id, order_number, total, advance_paid_amount, cod_remaining_amount, customer_name, city, shipping_address'
          )
          .single();

      if (orderError) throw orderError;

      // Save individual order items
      const orderItemsPayload = latestItems.map((item) => ({
        order_id: orderData.id,

        product_id: item.id || null,
        variant_id: item.variantId || null,

        product_name: item.name,
        size: item.size || null,
        color: item.color || null,
        sku: item.sku || null,

        price: Number(item.price),
        quantity: Number(item.quantity) || 1,

        image_url: item.image || null,
      }));

      const { error: itemsError } = await supabase
        .from('order_items')
        .insert(orderItemsPayload);

      if (itemsError) throw itemsError;

      // Update stock
      await decrementVariantStock(latestItems);

      // Clear cart and coupon after successful order
      localStorage.removeItem('vayra-cart');
      localStorage.removeItem('vayra-coupon');

      window.dispatchEvent(new Event('storage'));

      setItems([]);
      setCompletedOrder(orderData);

    } catch (err) {
      console.error('Checkout error:', err);

      alert(`Could not place order: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  }

  // Order success page
  if (completedOrder) {
    return (
      <>
        <Navbar />

        <section className="checkout-page">
          <div className="order-success-card">
            <CheckCircle2
              size={46}
              strokeWidth={1.5}
              color="#047857"
            />

            <span className="success-eyebrow">
              ORDER SUBMITTED
            </span>

            <h1>
              Thank you, {completedOrder.customer_name}!
            </h1>

            <p className="success-subtext">
              Your order is currently <strong>Pending</strong>{' '}
              verification. Once we confirm your Rs.{' '}
              {Number(
                completedOrder.advance_paid_amount
              ).toLocaleString('en-PK')}{' '}
              EasyPaisa delivery fee, your order will be{' '}
              <strong>Confirmed</strong> and dispatched.
            </p>

            <div className="success-meta-box">
              <div>
                <span>ORDER NUMBER</span>
                <strong>
                  {completedOrder.order_number}
                </strong>
              </div>

              <div>
                <span>ADVANCE DELIVERY FEE (EASYPAISA)</span>
                <strong>
                  Rs.{' '}
                  {Number(
                    completedOrder.advance_paid_amount
                  ).toLocaleString('en-PK')}
                </strong>
              </div>

              <div>
                <span>PAYABLE ON DELIVERY (COD)</span>
                <strong>
                  Rs.{' '}
                  {Number(
                    completedOrder.cod_remaining_amount
                  ).toLocaleString('en-PK')}
                </strong>
              </div>

              <div>
                <span>DELIVERY ADDRESS</span>
                <strong>
                  {completedOrder.shipping_address},{' '}
                  {completedOrder.city}
                </strong>
              </div>
            </div>

            <Link
              to="/"
              className="checkout-submit-btn"
              style={{
                display: 'inline-block',
                width: 'auto',
                textDecoration: 'none',
              }}
            >
              CONTINUE SHOPPING
            </Link>
          </div>
        </section>
      </>
    );
  }

  return (
    <>
      <Navbar />

      <section className="checkout-page">
        <Link to="/cart" className="checkout-back-link">
          <ArrowLeft size={15} />
          BACK TO BAG
        </Link>

        <h1 className="checkout-heading">
          Checkout
        </h1>

        {items.length === 0 ? (
          <div className="order-success-card">
            <ShoppingBag size={38} strokeWidth={1.4} />

            <h2>Your bag is empty</h2>

            <p className="success-subtext">
              Add items to your bag before checking out.
            </p>

            <Link
              to="/"
              className="checkout-submit-btn"
              style={{
                display: 'inline-block',
                width: 'auto',
                textDecoration: 'none',
              }}
            >
              RETURN TO SHOP
            </Link>
          </div>
        ) : (
          <div className="checkout-layout">

            {/* SHIPPING INFORMATION */}
            <form
              className="checkout-form-card"
              onSubmit={handlePlaceOrder}
            >
              <h2>1. Shipping Information</h2>

              <div className="checkout-field">
                <label>Full Name *</label>

                <input
                  type="text"
                  value={customerName}
                  onChange={(e) =>
                    setCustomerName(e.target.value)
                  }
                  placeholder="Enter your full name"
                  required
                />
              </div>

              <div className="checkout-row-2">
                <div className="checkout-field">
                  <label>Phone / WhatsApp Number *</label>

                  <input
                    type="tel"
                    value={customerPhone}
                    onChange={(e) =>
                      setCustomerPhone(e.target.value)
                    }
                    placeholder="03XX-XXXXXXX"
                    required
                  />
                </div>

                <div className="checkout-field">
                  <label>Email (optional)</label>

                  <input
                    type="email"
                    value={customerEmail}
                    onChange={(e) =>
                      setCustomerEmail(e.target.value)
                    }
                    placeholder="you@example.com"
                  />
                </div>
              </div>

              <div className="checkout-field">
                <label>City *</label>

                <input
                  type="text"
                  value={city}
                  onChange={(e) =>
                    setCity(e.target.value)
                  }
                  placeholder="e.g. Islamabad, Lahore, Karachi"
                  required
                />
              </div>

              <div className="checkout-field">
                <label>Complete Delivery Address *</label>

                <textarea
                  rows="3"
                  value={shippingAddress}
                  onChange={(e) =>
                    setShippingAddress(e.target.value)
                  }
                  placeholder="House #, Street, Sector / Area, Landmark"
                  required
                />
              </div>

              <div className="checkout-field">
                <label>Order Notes (optional)</label>

                <input
                  type="text"
                  value={notes}
                  onChange={(e) =>
                    setNotes(e.target.value)
                  }
                  placeholder="Any special delivery instructions..."
                />
              </div>

              {/* PAYMENT POLICY */}
              <div
                className="payment-box"
                style={{ marginTop: '24px' }}
              >
                <span className="payment-label">
                  2. ADVANCE DELIVERY CHARGES POLICY
                </span>

                <strong>
                  Pay Rs. {shippingFee.toLocaleString('en-PK')}{' '}
                  Delivery Fee on EasyPaisa to Confirm Your Order
                </strong>

                <p style={{ marginBottom: '14px' }}>
                  Under our delivery policy, customers pay the{' '}
                  <strong>
                    Rs. {shippingFee.toLocaleString('en-PK')}
                  </strong>{' '}
                  delivery fee in advance via EasyPaisa, and pay
                  the discounted product amount (
                  <strong>
                    Rs. {codRemaining.toLocaleString('en-PK')}
                  </strong>
                  ) in cash upon delivery. Your order is confirmed
                  once the delivery fee is verified.
                </p>

                <div
                  style={{
                    background: '#fff',
                    border: '1px solid #e2e2e2',
                    padding: '14px',
                    fontSize: '13px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px',
                    marginBottom: '16px',
                  }}
                >
                  <div>
                    <span style={{ color: '#777' }}>
                      Wallet:{' '}
                    </span>
                    <strong>
                      {EASYPAISA_ACCOUNT.method}
                    </strong>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '8px',
                    }}
                  >
                    <div>
                      <span style={{ color: '#777' }}>
                        EasyPaisa Number:{' '}
                      </span>

                      <strong>
                        {EASYPAISA_ACCOUNT.number}
                      </strong>
                    </div>

                    <button
                      type="button"
                      onClick={copyEasyPaisaNumber}
                      style={{
                        border: '1px solid #ddd',
                        background: '#fafafa',
                        padding: '4px 8px',
                        fontSize: '11px',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                      }}
                    >
                      {copied ? (
                        <>
                          <Check size={12} />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy size={12} />
                          Copy
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div className="checkout-field">
                  <label>
                    EasyPaisa Transaction ID / Sender Name *
                  </label>

                  <input
                    type="text"
                    value={paymentReference}
                    onChange={(e) =>
                      setPaymentReference(e.target.value)
                    }
                    placeholder="e.g. TID 123456789"
                  />
                </div>

                <div
                  className="checkout-field"
                  style={{ marginBottom: '12px' }}
                >
                  <label>Payment Screenshot *</label>

                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) =>
                      setProofFile(
                        e.target.files?.[0] || null
                      )
                    }
                  />

                  {proofFile && (
                    <img
                      src={URL.createObjectURL(proofFile)}
                      alt="EasyPaisa screenshot preview"
                      style={{
                        marginTop: '10px',
                        maxHeight: '180px',
                        border: '1px solid #ddd',
                        display: 'block',
                      }}
                    />
                  )}
                </div>

                <label
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '8px',
                    fontSize: '12px',
                    color: '#444',
                    cursor: 'pointer',
                    marginTop: '10px',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={acceptedPolicy}
                    onChange={(e) =>
                      setAcceptedPolicy(e.target.checked)
                    }
                    style={{ marginTop: '2px' }}
                    required
                  />

                  <span>
                    I agree to the Advance Delivery Charges
                    Policy: Rs.{' '}
                    {shippingFee.toLocaleString('en-PK')}{' '}
                    delivery fee is paid first via EasyPaisa,
                    order is confirmed after verification, and
                    Rs.{' '}
                    {codRemaining.toLocaleString('en-PK')}{' '}
                    is paid on delivery.
                  </span>
                </label>
              </div>

              <button
                type="submit"
                className="checkout-submit-btn"
                disabled={submitting}
              >
                {submitting
                  ? 'SUBMITTING ORDER...'
                  : 'SUBMIT PAYMENT & PLACE ORDER'}
              </button>
            </form>

            {/* ORDER SUMMARY */}
            <aside className="checkout-summary-card">
              <h2>
                Your Order ({items.length})
              </h2>

              <div className="checkout-items-list">
                {items.map((item, idx) => (
                  <div
                    className="checkout-item-row"
                    key={`${item.id}-${item.size}-${item.color}-${idx}`}
                  >
                    <div className="checkout-item-info">
                      <strong>{item.name}</strong>

                      <span>
                        {item.size || 'Std'}
                        {item.color ? ` / ${item.color}` : ''} ×{' '}
                        {item.quantity}
                      </span>
                    </div>

                    <span className="checkout-item-price">
                      Rs.{' '}
                      {(
                        Number(item.price || 0) *
                        Number(item.quantity || 1)
                      ).toLocaleString('en-PK')}
                    </span>
                  </div>
                ))}
              </div>

              <div className="checkout-divider" />

              <div className="checkout-total-row">
                <span>Products Subtotal</span>
                <span>
                  Rs. {subtotal.toLocaleString('en-PK')}
                </span>
              </div>

              {discount > 0 && (
                <div
                  className="checkout-total-row"
                  style={{ color: '#47734e' }}
                >
                  <span>
                    <Tag size={13} /> VAYRA10 Discount (10%)
                  </span>

                  <span>
                    - Rs. {discount.toLocaleString('en-PK')}
                  </span>
                </div>
              )}

              <div className="checkout-total-row">
                <span>Product Amount After Discount (COD)</span>
                <span>
                  Rs. {codRemaining.toLocaleString('en-PK')}
                </span>
              </div>

              <div className="checkout-total-row">
                <span>Advance Delivery Fee</span>
                <span>
                  Rs. {shippingFee.toLocaleString('en-PK')}
                </span>
              </div>

              <div className="checkout-divider" />

              <div className="checkout-total-row grand-total">
                <span>Total Order Value</span>
                <span>
                  Rs. {total.toLocaleString('en-PK')}
                </span>
              </div>

              <div
                style={{
                  marginTop: '14px',
                  padding: '10px 12px',
                  background: '#fff',
                  border: '1px solid #e5e5e5',
                  fontSize: '12px',
                  lineHeight: 1.5,
                }}
              >
                <div>
                  <strong>Pay Now (EasyPaisa):</strong> Rs.{' '}
                  {shippingFee.toLocaleString('en-PK')}
                </div>

                <div>
                  <strong>Pay on Delivery:</strong> Rs.{' '}
                  {codRemaining.toLocaleString('en-PK')}
                </div>
              </div>
            </aside>
          </div>
        )}
      </section>
    </>
  );
}
