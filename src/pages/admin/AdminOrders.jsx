import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import './AddProduct.css';

const ORDER_STATUSES = [
  { value: 'pending', label: 'Pending', bg: '#fffbeb', color: '#b45309' },
  { value: 'confirmed', label: 'Confirmed', bg: '#eff6ff', color: '#1d4ed8' },
  { value: 'shipped', label: 'Shipped', bg: '#f3e8ff', color: '#7e22ce' },
  { value: 'delivered', label: 'Done / Delivered', bg: '#ecfdf5', color: '#047857' },
  { value: 'cancelled', label: 'Cancelled', bg: '#fef2f2', color: '#b91c1c' },
];

export default function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [expandedOrderId, setExpandedOrderId] = useState(null);
  const [statusFilter, setStatusFilter] = useState('active');
  const [searchTerm, setSearchTerm] = useState('');

  async function fetchOrders() {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('orders')
        .select(`
          *,
          order_items (*)
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setOrders(data || []);
    } catch (err) {
      console.error('Error loading orders:', err);
      alert(`Failed to load orders: ${err.message}`);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchOrders();
  }, []);

  async function handleStatusChange(orderId, nextStatus) {
    setUpdatingId(orderId);
    try {
      const { error } = await supabase
        .from('orders')
        .update({ status: nextStatus })
        .eq('id', orderId);

      if (error) throw error;

      setOrders((prev) =>
        prev.map((order) =>
          order.id === orderId ? { ...order, status: nextStatus } : order
        )
      );

      if (['shipped', 'delivered'].includes(nextStatus) && expandedOrderId === orderId) {
        setExpandedOrderId(null);
      }
    } catch (err) {
      console.error('Status update error:', err);
      alert(`Failed to update order status: ${err.message}`);
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleDeleteOrder(order) {
    const confirmed = window.confirm(
      `Delete order ${order.order_number} (${order.customer_name})? This cannot be undone.`
    );
    if (!confirmed) return;

    setDeletingId(order.id);
    try {
      const { error } = await supabase
        .from('orders')
        .delete()
        .eq('id', order.id);

      if (error) throw error;

      setOrders((prev) => prev.filter((item) => item.id !== order.id));
      if (expandedOrderId === order.id) {
        setExpandedOrderId(null);
      }
    } catch (err) {
      console.error('Delete order error:', err);
      alert(`Failed to delete order: ${err.message}`);
    } finally {
      setDeletingId(null);
    }
  }

  const activeOrders = orders.filter(
    (o) => !['shipped', 'delivered'].includes(o.status)
  );
  const completedOrders = orders.filter((o) =>
    ['shipped', 'delivered'].includes(o.status)
  );
  const pendingCount = orders.filter((o) => o.status === 'pending').length;
  const confirmedCount = orders.filter((o) => o.status === 'confirmed').length;
  const doneCount = orders.filter((o) =>
    ['shipped', 'delivered'].includes(o.status)
  ).length;
  const totalRevenue = orders
    .filter((o) => o.status !== 'cancelled')
    .reduce((sum, o) => sum + (Number(o.total) || 0), 0);

  const filteredOrders = orders.filter((order) => {
    const query = searchTerm.toLowerCase().trim();
    const matchesSearch =
      !query ||
      order.order_number?.toLowerCase().includes(query) ||
      order.customer_name?.toLowerCase().includes(query) ||
      order.customer_phone?.toLowerCase().includes(query) ||
      order.city?.toLowerCase().includes(query);

    let matchesStatus = false;
    if (statusFilter === 'active') {
      // Automatically hides shipped or delivered/done orders from the active queue
      matchesStatus = !['shipped', 'delivered'].includes(order.status);
    } else if (statusFilter === 'completed') {
      matchesStatus = ['shipped', 'delivered'].includes(order.status);
    } else {
      matchesStatus = order.status === statusFilter;
    }

    return matchesSearch && matchesStatus;
  });

  function getStatusMeta(status) {
    return (
      ORDER_STATUSES.find((s) => s.value === status) || ORDER_STATUSES[0]
    );
  }

  return (
    <div className="add-product-page">
      <div className="add-product-header">
        <div>
          <h1>Orders</h1>
          <p>
            Active orders needing action. Shipped or done orders automatically move
            out of the active queue.
          </p>
        </div>

        <button
          type="button"
          className="cancel-btn"
          onClick={fetchOrders}
          disabled={loading}
        >
          Refresh
        </button>
      </div>

      {/* Summary Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: '16px',
          marginBottom: '24px',
        }}
      >
        <div className="product-form-card" style={{ padding: '18px' }}>
          <span className="form-hint">ACTIVE ORDERS</span>
          <h2 style={{ margin: '6px 0 0', fontSize: '24px' }}>
            {activeOrders.length}
          </h2>
        </div>

        <div className="product-form-card" style={{ padding: '18px' }}>
          <span className="form-hint">PENDING VERIFICATION</span>
          <h2 style={{ margin: '6px 0 0', fontSize: '24px', color: '#b45309' }}>
            {pendingCount}
          </h2>
        </div>

        <div className="product-form-card" style={{ padding: '18px' }}>
          <span className="form-hint">CONFIRMED</span>
          <h2 style={{ margin: '6px 0 0', fontSize: '24px', color: '#1d4ed8' }}>
            {confirmedCount}
          </h2>
        </div>

        <div className="product-form-card" style={{ padding: '18px' }}>
          <span className="form-hint">SHIPPED / DONE</span>
          <h2 style={{ margin: '6px 0 0', fontSize: '24px', color: '#047857' }}>
            {doneCount}
          </h2>
        </div>

        <div className="product-form-card" style={{ padding: '18px' }}>
          <span className="form-hint">GROSS SALES</span>
          <h2 style={{ margin: '6px 0 0', fontSize: '22px' }}>
            Rs. {totalRevenue.toLocaleString('en-PK')}
          </h2>
        </div>
      </div>

      {/* Search & Status Filters */}
      <section className="product-form-card" style={{ marginBottom: '20px' }}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '12px',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by order #, customer name, phone, or city..."
            style={{ maxWidth: '380px' }}
          />

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="cancel-btn"
              onClick={() => setStatusFilter('active')}
              style={{
                background: statusFilter === 'active' ? '#222' : '#fff',
                color: statusFilter === 'active' ? '#fff' : '#222',
                borderColor: statusFilter === 'active' ? '#222' : '#ddd',
              }}
            >
              Active ({activeOrders.length})
            </button>

            <button
              type="button"
              className="cancel-btn"
              onClick={() => setStatusFilter('pending')}
              style={{
                background: statusFilter === 'pending' ? '#222' : '#fff',
                color: statusFilter === 'pending' ? '#fff' : '#222',
                borderColor: statusFilter === 'pending' ? '#222' : '#ddd',
              }}
            >
              Pending ({pendingCount})
            </button>

            <button
              type="button"
              className="cancel-btn"
              onClick={() => setStatusFilter('confirmed')}
              style={{
                background: statusFilter === 'confirmed' ? '#222' : '#fff',
                color: statusFilter === 'confirmed' ? '#fff' : '#222',
                borderColor: statusFilter === 'confirmed' ? '#222' : '#ddd',
              }}
            >
              Confirmed ({confirmedCount})
            </button>

            <button
              type="button"
              className="cancel-btn"
              onClick={() => setStatusFilter('completed')}
              style={{
                background: statusFilter === 'completed' ? '#222' : '#fff',
                color: statusFilter === 'completed' ? '#fff' : '#222',
                borderColor: statusFilter === 'completed' ? '#222' : '#ddd',
              }}
            >
              Shipped / Done ({completedOrders.length})
            </button>

            <button
              type="button"
              className="cancel-btn"
              onClick={() => setStatusFilter('cancelled')}
              style={{
                background: statusFilter === 'cancelled' ? '#222' : '#fff',
                color: statusFilter === 'cancelled' ? '#fff' : '#222',
                borderColor: statusFilter === 'cancelled' ? '#222' : '#ddd',
              }}
            >
              Cancelled
            </button>
          </div>
        </div>
      </section>

      {/* Orders List */}
      <section className="product-form-card">
        {loading ? (
          <p className="form-hint">Loading orders...</p>
        ) : filteredOrders.length === 0 ? (
          <p className="form-hint">
            {statusFilter === 'active'
              ? 'No active orders right now. Shipped or done orders are cleared from this list.'
              : 'No orders match the selected filter.'}
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {filteredOrders.map((order) => {
              const meta = getStatusMeta(order.status);
              const isExpanded = expandedOrderId === order.id;
              const items = order.order_items || [];

              return (
                <div
                  key={order.id}
                  style={{
                    border: '1px solid #eee',
                    borderRadius: '8px',
                    padding: '16px',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '12px',
                    }}
                  >
                    <div>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '10px',
                        }}
                      >
                        <strong style={{ fontSize: '15px' }}>
                          {order.order_number}
                        </strong>
                        <span
                          style={{
                            padding: '3px 10px',
                            borderRadius: '999px',
                            fontSize: '12px',
                            fontWeight: 600,
                            background: meta.bg,
                            color: meta.color,
                          }}
                        >
                          {meta.label}
                        </span>
                      </div>

                      <p className="form-hint" style={{ margin: '6px 0 0' }}>
                        {order.customer_name} • {order.customer_phone} •{' '}
                        {order.city} •{' '}
                        {new Date(order.created_at).toLocaleDateString('en-PK', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </p>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        flexWrap: 'wrap',
                      }}
                    >
                      <strong style={{ fontSize: '15px' }}>
                        Rs. {Number(order.total).toLocaleString('en-PK')}
                      </strong>

                      <select
                        value={order.status}
                        disabled={updatingId === order.id}
                        onChange={(e) =>
                          handleStatusChange(order.id, e.target.value)
                        }
                        style={{
                          width: 'auto',
                          padding: '8px 10px',
                          fontSize: '13px',
                        }}
                      >
                        {ORDER_STATUSES.map((st) => (
                          <option key={st.value} value={st.value}>
                            {st.label}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        className="cancel-btn"
                        style={{ padding: '8px 12px' }}
                        onClick={() =>
                          setExpandedOrderId(isExpanded ? null : order.id)
                        }
                      >
                        {isExpanded ? 'Hide Details' : `Items (${items.length})`}
                      </button>

                      <button
                        type="button"
                        className="remove-variant-btn"
                        style={{ padding: '8px 12px', fontSize: '12px' }}
                        disabled={deletingId === order.id}
                        onClick={() => handleDeleteOrder(order)}
                      >
                        {deletingId === order.id ? 'Deleting...' : 'Delete'}
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div
                      style={{
                        marginTop: '16px',
                        paddingTop: '14px',
                        borderTop: '1px solid #f0f0f0',
                        display: 'grid',
                        gridTemplateColumns:
                          'repeat(auto-fit, minmax(240px, 1fr))',
                        gap: '18px',
                      }}
                    >
                      <div>
                        <span className="form-hint">SHIPPING & PAYMENT</span>
                        <p style={{ margin: '6px 0', fontSize: '13px' }}>
                          <strong>Address:</strong> {order.shipping_address},{' '}
                          {order.city}
                        </p>
                        {order.customer_email && (
                          <p style={{ margin: '4px 0', fontSize: '13px' }}>
                            <strong>Email:</strong> {order.customer_email}
                          </p>
                        )}
                        <p style={{ margin: '4px 0', fontSize: '13px' }}>
                          <strong>Payment:</strong> {order.payment_method}
                        </p>
                        {order.payment_reference && (
                          <p style={{ margin: '4px 0', fontSize: '13px' }}>
                            <strong>EasyPaisa TID / Ref:</strong>{' '}
                            {order.payment_reference}
                          </p>
                        )}
                        <p style={{ margin: '4px 0', fontSize: '13px' }}>
                          <strong>Advance Fee:</strong> Rs.{' '}
                          {Number(
                            order.advance_paid_amount || order.shipping_fee || 0
                          ).toLocaleString('en-PK')}{' '}
                          • <strong>COD Remaining:</strong> Rs.{' '}
                          {Number(
                            order.cod_remaining_amount || order.subtotal || 0
                          ).toLocaleString('en-PK')}
                        </p>
                        {order.notes && (
                          <p style={{ margin: '4px 0', fontSize: '13px' }}>
                            <strong>Notes:</strong> {order.notes}
                          </p>
                        )}

                        {order.payment_proof_url && (
                          <div style={{ marginTop: '10px' }}>
                            <span
                              className="form-hint"
                              style={{ display: 'block', marginBottom: '6px' }}
                            >
                              PAYMENT SCREENSHOT
                            </span>
                            <a
                              href={order.payment_proof_url}
                              target="_blank"
                              rel="noreferrer"
                            >
                              <img
                                src={order.payment_proof_url}
                                alt="EasyPaisa payment proof"
                                style={{
                                  maxWidth: '220px',
                                  maxHeight: '220px',
                                  borderRadius: '6px',
                                  border: '1px solid #ddd',
                                  display: 'block',
                                }}
                              />
                            </a>
                          </div>
                        )}

                        {order.status === 'pending' && (
                          <button
                            type="button"
                            className="save-product-btn"
                            style={{
                              width: 'auto',
                              padding: '9px 16px',
                              marginTop: '12px',
                              fontSize: '12px',
                            }}
                            disabled={updatingId === order.id}
                            onClick={() =>
                              handleStatusChange(order.id, 'confirmed')
                            }
                          >
                            Verify Fee & Confirm Order
                          </button>
                        )}
                      </div>

                      <div>
                        <span className="form-hint">ORDERED ITEMS</span>
                        <div
                          style={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '8px',
                            marginTop: '8px',
                          }}
                        >
                          {items.map((item) => (
                            <div
                              key={item.id}
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                fontSize: '13px',
                                padding: '8px 10px',
                                background: '#fafafa',
                                borderRadius: '5px',
                              }}
                            >
                              <span>
                                <strong>{item.product_name}</strong> (
                                {item.size || 'Std'}
                                {item.color ? ` / ${item.color}` : ''}) ×{' '}
                                {item.quantity}
                              </span>
                              <span>
                                Rs.{' '}
                                {(
                                  Number(item.price) * Number(item.quantity)
                                ).toLocaleString('en-PK')}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}