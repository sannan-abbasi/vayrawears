import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import './AddProduct.css';

export default function AdminProducts() {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  async function fetchProducts() {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('products')
        .select(`
          id,
          name,
          price,
          compare_at_price,
          status,
          is_featured,
          created_at,
          category:categories(name),
          product_images(image_url, view_type, sort_order),
          product_sizes(stock)
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setProducts(data || []);
    } catch (err) {
      console.error('Error loading products:', err);
      alert(`Failed to load products: ${err.message}`);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchProducts();
  }, []);

  async function handleTogglePublish(product) {
    const nextStatus = product.status === 'published' ? 'draft' : 'published';
    try {
      const { error } = await supabase
        .from('products')
        .update({ status: nextStatus })
        .eq('id', product.id);

      if (error) throw error;

      setProducts((prev) =>
        prev.map((item) =>
          item.id === product.id ? { ...item, status: nextStatus } : item
        )
      );
    } catch (err) {
      console.error('Status update error:', err);
      alert(`Failed to update status: ${err.message}`);
    }
  }

  async function handleDelete(product) {
    const confirmed = window.confirm(
      `Delete "${product.name}"? This cannot be undone.`
    );
    if (!confirmed) return;

    try {
      const { error } = await supabase
        .from('products')
        .delete()
        .eq('id', product.id);

      if (error) throw error;
      setProducts((prev) => prev.filter((item) => item.id !== product.id));
    } catch (err) {
      console.error('Delete product error:', err);
      alert(`Failed to delete product: ${err.message}`);
    }
  }

  const filtered = products.filter((p) => {
    const q = search.toLowerCase().trim();
    if (!q) return true;
    return (
      p.name?.toLowerCase().includes(q) ||
      p.category?.name?.toLowerCase().includes(q) ||
      p.status?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="add-product-page">
      <div className="add-product-header">
        <div>
          <h1>Products</h1>
          <p>Manage, publish, or edit items in your VAYRA WEARS catalog.</p>
        </div>

        <Link
          to="/admin/products/new"
          className="save-product-btn"
          style={{
            width: 'auto',
            padding: '11px 18px',
            textDecoration: 'none',
            display: 'inline-block',
          }}
        >
          + Add Product
        </Link>
      </div>

      <section className="product-form-card" style={{ marginBottom: '20px' }}>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search products by name, category, or status..."
          style={{ maxWidth: '380px' }}
        />
      </section>

      <section className="product-form-card">
        {loading ? (
          <p className="form-hint">Loading products...</p>
        ) : filtered.length === 0 ? (
          <p className="form-hint">No products found.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {filtered.map((product) => {
              const images = [...(product.product_images || [])].sort(
                (a, b) => (a.sort_order || 0) - (b.sort_order || 0)
              );
              const thumb =
                images.find((i) => i.view_type === 'front')?.image_url ||
                images[0]?.image_url ||
                '';
              const totalStock = (product.product_sizes || []).reduce(
                (sum, s) => sum + (Number(s.stock) || 0),
                0
              );
              const isPublished = product.status === 'published';

              return (
                <div
                  key={product.id}
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '14px',
                    padding: '12px 14px',
                    border: '1px solid #eee',
                    borderRadius: '6px',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                    }}
                  >
                    {thumb ? (
                      <img
                        src={thumb}
                        alt={product.name}
                        style={{
                          width: '52px',
                          height: '64px',
                          objectFit: 'cover',
                          borderRadius: '5px',
                          background: '#f7f7f7',
                        }}
                      />
                    ) : (
                      <div
                        style={{
                          width: '52px',
                          height: '64px',
                          borderRadius: '5px',
                          background: '#f3f3f3',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '11px',
                          color: '#888',
                        }}
                      >
                        No Img
                      </div>
                    )}

                    <div>
                      <strong style={{ fontSize: '14px' }}>
                        {product.name}
                      </strong>
                      <div className="form-hint" style={{ marginTop: '4px' }}>
                        Rs. {Number(product.price).toLocaleString('en-PK')} •{' '}
                        {product.category?.name || 'Uncategorized'} • Stock:{' '}
                        {totalStock}
                      </div>
                    </div>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      flexWrap: 'wrap',
                    }}
                  >
                    <span
                      style={{
                        padding: '4px 10px',
                        borderRadius: '999px',
                        fontSize: '12px',
                        fontWeight: 600,
                        background: isPublished ? '#ecfdf5' : '#fffbeb',
                        color: isPublished ? '#047857' : '#b45309',
                      }}
                    >
                      {product.status || 'draft'}
                    </span>

                    <button
                      type="button"
                      className="cancel-btn"
                      onClick={() => handleTogglePublish(product)}
                    >
                      {isPublished ? 'Unpublish' : 'Publish'}
                    </button>

                    <button
                      type="button"
                      className="cancel-btn"
                      style={{
                        background: '#222',
                        color: '#fff',
                        borderColor: '#222',
                      }}
                      onClick={() =>
                        navigate(`/admin/products/${product.id}/edit`)
                      }
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      className="remove-variant-btn"
                      style={{ padding: '10px 12px', fontSize: '13px' }}
                      onClick={() => handleDelete(product)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}