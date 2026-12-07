import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import './AddProduct.css';

export default function AdminInventory() {
  const [variants, setVariants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);
  const [editedStocks, setEditedStocks] = useState({});
  const [searchTerm, setSearchTerm] = useState('');
  const [stockFilter, setStockFilter] = useState('all');

  async function fetchInventory() {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('product_sizes')
        .select(`
          id,
          size,
          color,
          stock,
          sku,
          product:products (
            id,
            name,
            status,
            price,
            category:categories ( name )
          )
        `)
        .order('stock', { ascending: true });

      if (error) throw error;

      const list = data || [];
      setVariants(list);

      const initialEdits = {};
      list.forEach((item) => {
        initialEdits[item.id] = item.stock ?? 0;
      });
      setEditedStocks(initialEdits);
    } catch (err) {
      console.error('Inventory load error:', err);
      alert(`Failed to load inventory: ${err.message}`);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchInventory();
  }, []);

  function handleStockInput(id, value) {
    const parsed = value === '' ? '' : Math.max(0, Math.floor(Number(value)));
    setEditedStocks((prev) => ({
      ...prev,
      [id]: parsed,
    }));
  }

  function stepStock(id, delta) {
    setEditedStocks((prev) => {
      const current = Number(prev[id]) || 0;
      return {
        ...prev,
        [id]: Math.max(0, current + delta),
      };
    });
  }

  async function saveStock(variant) {
    const nextStock = Number(editedStocks[variant.id]);

    if (Number.isNaN(nextStock) || nextStock < 0 || !Number.isInteger(nextStock)) {
      alert('Please enter a valid whole number (0 or higher).');
      return;
    }

    setSavingId(variant.id);
    try {
      const { error } = await supabase
        .from('product_sizes')
        .update({ stock: nextStock })
        .eq('id', variant.id);

      if (error) throw error;

      setVariants((prev) =>
        prev.map((item) =>
          item.id === variant.id ? { ...item, stock: nextStock } : item
        )
      );
    } catch (err) {
      console.error('Stock update error:', err);
      alert(`Failed to update stock: ${err.message}`);
    } finally {
      setSavingId(null);
    }
  }

  const totalVariants = variants.length;
  const totalUnits = variants.reduce(
    (sum, item) => sum + (Number(item.stock) || 0),
    0
  );
  const lowStockCount = variants.filter(
    (item) => Number(item.stock) > 0 && Number(item.stock) <= 5
  ).length;
  const outOfStockCount = variants.filter(
    (item) => Number(item.stock) <= 0
  ).length;

  const filteredVariants = variants.filter((item) => {
    const productName = item.product?.name?.toLowerCase() || '';
    const sku = item.sku?.toLowerCase() || '';
    const color = item.color?.toLowerCase() || '';
    const size = item.size?.toLowerCase() || '';
    const query = searchTerm.toLowerCase().trim();

    const matchesSearch =
      !query ||
      productName.includes(query) ||
      sku.includes(query) ||
      color.includes(query) ||
      size.includes(query);

    const stock = Number(item.stock) || 0;
    const matchesStatus =
      stockFilter === 'all' ||
      (stockFilter === 'out' && stock <= 0) ||
      (stockFilter === 'low' && stock > 0 && stock <= 5) ||
      (stockFilter === 'in' && stock > 5);

    return matchesSearch && matchesStatus;
  });

  return (
    <div className="add-product-page">
      <div className="add-product-header">
        <div>
          <h1>Inventory</h1>
          <p>Monitor and update stock levels across all product sizes and colors.</p>
        </div>

        <button
          type="button"
          className="cancel-btn"
          onClick={fetchInventory}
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
          <span className="form-hint">TOTAL VARIANTS</span>
          <h2 style={{ margin: '6px 0 0', fontSize: '24px' }}>{totalVariants}</h2>
        </div>

        <div className="product-form-card" style={{ padding: '18px' }}>
          <span className="form-hint">TOTAL UNITS IN STOCK</span>
          <h2 style={{ margin: '6px 0 0', fontSize: '24px' }}>{totalUnits}</h2>
        </div>

        <div className="product-form-card" style={{ padding: '18px' }}>
          <span className="form-hint">LOW STOCK (1–5)</span>
          <h2 style={{ margin: '6px 0 0', fontSize: '24px', color: '#b45309' }}>
            {lowStockCount}
          </h2>
        </div>

        <div className="product-form-card" style={{ padding: '18px' }}>
          <span className="form-hint">OUT OF STOCK</span>
          <h2 style={{ margin: '6px 0 0', fontSize: '24px', color: '#c33' }}>
            {outOfStockCount}
          </h2>
        </div>
      </div>

      {/* Search & Filter Bar */}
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
            placeholder="Search by product name, SKU, size, or color..."
            style={{ maxWidth: '380px' }}
          />

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {[
              { id: 'all', label: `All (${totalVariants})` },
              { id: 'low', label: `Low Stock (${lowStockCount})` },
              { id: 'out', label: `Out of Stock (${outOfStockCount})` },
              { id: 'in', label: 'Healthy (>5)' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                className="cancel-btn"
                onClick={() => setStockFilter(tab.id)}
                style={{
                  background: stockFilter === tab.id ? '#222' : '#fff',
                  color: stockFilter === tab.id ? '#fff' : '#222',
                  borderColor: stockFilter === tab.id ? '#222' : '#ddd',
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Inventory Table */}
      <section className="product-form-card">
        {loading ? (
          <p className="form-hint">Loading inventory...</p>
        ) : filteredVariants.length === 0 ? (
          <p className="form-hint">No inventory items match your filter.</p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                fontSize: '13px',
              }}
            >
              <thead>
                <tr
                  style={{
                    textAlign: 'left',
                    borderBottom: '1px solid #eee',
                    color: '#666',
                  }}
                >
                  <th style={{ padding: '12px 10px' }}>Product</th>
                  <th style={{ padding: '12px 10px' }}>Variant</th>
                  <th style={{ padding: '12px 10px' }}>SKU</th>
                  <th style={{ padding: '12px 10px' }}>Status</th>
                  <th style={{ padding: '12px 10px' }}>Stock Quantity</th>
                  <th style={{ padding: '12px 10px' }}>Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredVariants.map((item) => {
                  const currentStock = Number(item.stock) || 0;
                  const draftStock = editedStocks[item.id] ?? currentStock;
                  const hasChanged = Number(draftStock) !== currentStock;

                  let badgeBg = '#ecfdf5';
                  let badgeColor = '#047857';
                  let badgeText = 'In Stock';

                  if (currentStock <= 0) {
                    badgeBg = '#fef2f2';
                    badgeColor = '#b91c1c';
                    badgeText = 'Out of Stock';
                  } else if (currentStock <= 5) {
                    badgeBg = '#fffbeb';
                    badgeColor = '#b45309';
                    badgeText = 'Low Stock';
                  }

                  return (
                    <tr
                      key={item.id}
                      style={{ borderBottom: '1px solid #f3f3f3' }}
                    >
                      <td style={{ padding: '12px 10px' }}>
                        <strong style={{ display: 'block' }}>
                          {item.product?.name || 'Unnamed Product'}
                        </strong>
                        <span className="form-hint">
                          {item.product?.category?.name || 'Uncategorized'}
                          {item.product?.status
                            ? ` • ${item.product.status}`
                            : ''}
                        </span>
                      </td>

                      <td style={{ padding: '12px 10px' }}>
                        <strong>{item.size}</strong> — {item.color}
                      </td>

                      <td style={{ padding: '12px 10px', color: '#666' }}>
                        {item.sku || '—'}
                      </td>

                      <td style={{ padding: '12px 10px' }}>
                        <span
                          style={{
                            padding: '4px 10px',
                            borderRadius: '999px',
                            fontSize: '12px',
                            fontWeight: 600,
                            background: badgeBg,
                            color: badgeColor,
                          }}
                        >
                          {badgeText}
                        </span>
                      </td>

                      <td style={{ padding: '12px 10px' }}>
                        <div
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                          }}
                        >
                          <button
                            type="button"
                            className="cancel-btn"
                            style={{ padding: '6px 10px' }}
                            onClick={() => stepStock(item.id, -1)}
                          >
                            -
                          </button>

                          <input
                            type="number"
                            min="0"
                            step="1"
                            value={draftStock}
                            onChange={(e) =>
                              handleStockInput(item.id, e.target.value)
                            }
                            style={{
                              width: '72px',
                              padding: '7px 8px',
                              textAlign: 'center',
                            }}
                          />

                          <button
                            type="button"
                            className="cancel-btn"
                            style={{ padding: '6px 10px' }}
                            onClick={() => stepStock(item.id, 1)}
                          >
                            +
                          </button>
                        </div>
                      </td>

                      <td style={{ padding: '12px 10px' }}>
                        <button
                          type="button"
                          className="save-product-btn"
                          style={{
                            width: 'auto',
                            padding: '8px 14px',
                            fontSize: '12px',
                            opacity: hasChanged ? 1 : 0.45,
                          }}
                          disabled={!hasChanged || savingId === item.id}
                          onClick={() => saveStock(item)}
                        >
                          {savingId === item.id ? 'Saving...' : 'Save'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}