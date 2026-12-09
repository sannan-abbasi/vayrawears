
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import './AddProduct.css';

export default function AdminProducts() {
  const navigate = useNavigate();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [busyProductId, setBusyProductId] = useState(null);
  const [loadError, setLoadError] = useState('');

  const requestIdRef = useRef(0);
  const mountedRef = useRef(false);

  // FETCH PRODUCTS
  const fetchProducts = useCallback(async (showLoader = true) => {
    const requestId = ++requestIdRef.current;

    if (showLoader) {
      setLoading(true);
    } else {
      setRefreshing(true);
    }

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
          product_images(
            id,
            image_url,
            view_type,
            sort_order
          ),
          product_sizes(
            id,
            size,
            color,
            stock
          )
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;

      if (
        !mountedRef.current ||
        requestId !== requestIdRef.current
      ) return;

      setProducts(data || []);
      setLoadError('');

    } catch (err) {
      console.error('Error loading products:', err);

      if (
        !mountedRef.current ||
        requestId !== requestIdRef.current
      ) return;

      setLoadError(err.message || 'Could not load products.');

    } finally {
      if (
        mountedRef.current &&
        requestId === requestIdRef.current
      ) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  // INITIAL LOAD + REALTIME SUBSCRIPTION
  useEffect(() => {
    mountedRef.current = true;

    fetchProducts(true);

    let refreshTimer;

    // Debounce multiple database events.
    function scheduleRefresh() {
      clearTimeout(refreshTimer);

      refreshTimer = setTimeout(() => {
        fetchProducts(false);
      }, 400);
    }

    const channel = supabase
      .channel('vayra-admin-products')

      // Product changes
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'products',
        },
        scheduleRefresh
      )

      // Product image changes
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'product_images',
        },
        scheduleRefresh
      )

      // Stock and size changes
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'product_sizes',
        },
        scheduleRefresh
      )

      // Category changes
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'categories',
        },
        scheduleRefresh
      )

      .subscribe((status) => {
        if (status === 'CHANNEL_ERROR') {
          console.error('Supabase Realtime connection error.');
        }
      });

    // Refresh when returning to this browser tab.
    function handleVisibilityChange() {
      if (document.visibilityState === 'visible') {
        fetchProducts(false);
      }
    }

    function handleWindowFocus() {
      fetchProducts(false);
    }

    document.addEventListener(
      'visibilitychange',
      handleVisibilityChange
    );

    window.addEventListener('focus', handleWindowFocus);

    return () => {
      mountedRef.current = false;

      clearTimeout(refreshTimer);

      requestIdRef.current++;

      document.removeEventListener(
        'visibilitychange',
        handleVisibilityChange
      );

      window.removeEventListener('focus', handleWindowFocus);

      supabase.removeChannel(channel);
    };
  }, [fetchProducts]);

  // TOGGLE PUBLISH STATUS
  async function handleTogglePublish(product) {
    if (busyProductId) return;

    const nextStatus =
      product.status === 'published' ? 'draft' : 'published';

    setBusyProductId(product.id);

    try {
      const { error } = await supabase
        .from('products')
        .update({ status: nextStatus })
        .eq('id', product.id);

      if (error) throw error;

      setProducts(current =>
        current.map(item =>
          item.id === product.id
            ? { ...item, status: nextStatus }
            : item
        )
      );

    } catch (err) {
      console.error('Status update error:', err);

      alert(`Failed to update status: ${err.message}`);

    } finally {
      setBusyProductId(null);
    }
  }

  // DELETE PRODUCT
  async function handleDelete(product) {
    if (busyProductId) return;

    const confirmed = window.confirm(
      `Are you sure you want to delete "${product.name}"?\n\nThis action cannot be undone.`
    );

    if (!confirmed) return;

    setBusyProductId(product.id);

    try {
      const { error } = await supabase
        .from('products')
        .delete()
        .eq('id', product.id);

      if (error) throw error;

      setProducts(current =>
        current.filter(item => item.id !== product.id)
      );

    } catch (err) {
      console.error('Delete product error:', err);

      alert(`Failed to delete product: ${err.message}`);

    } finally {
      setBusyProductId(null);
    }
  }

  // MANUAL REFRESH
  function handleRefresh() {
    fetchProducts(false);
  }

  // SEARCH FILTER
  const filtered = products.filter(product => {
    const query = search.toLowerCase().trim();

    if (!query) return true;

    return (
      product.name?.toLowerCase().includes(query) ||
      product.category?.name?.toLowerCase().includes(query) ||
      product.status?.toLowerCase().includes(query) ||
      product.fabric?.toLowerCase().includes(query)
    );
  });

  // STOCK CALCULATION
  function getTotalStock(product) {
    return (product.product_sizes || []).reduce(
      (sum, variant) => sum + (Number(variant.stock) || 0),
      0
    );
  }

  // IMAGE SELECTION
  function getProductImage(product) {
    const images = [...(product.product_images || [])].sort(
      (a, b) => (a.sort_order || 0) - (b.sort_order || 0)
    );

    return (
      images.find(image => image.view_type === 'front')?.image_url ||
      images[0]?.image_url ||
      ''
    );
  }

  return (
    <div className="add-product-page">

      {/* HEADER */}
      <div className="add-product-header">
        <div>
          <h1>Products</h1>

          <p>
            Manage, publish, or edit items in your VAYRA WEARS catalog.
          </p>

          <p className="form-hint">
            {products.length} products in your store
            {refreshing ? ' • Updating...' : ''}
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
          <button
            type="button"
            className="cancel-btn"
            onClick={handleRefresh}
            disabled={loading || refreshing}
          >
            {refreshing ? 'Refreshing...' : '↻ Refresh'}
          </button>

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
      </div>

      {/* SEARCH */}
      <section
        className="product-form-card"
        style={{ marginBottom: '20px' }}
      >
        <h2>Find Products</h2>

        <input
          type="text"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search products by name, category, or status..."
          style={{
            maxWidth: '450px',
            width: '100%',
          }}
        />
      </section>

      {/* PRODUCT LIST */}
      <section className="product-form-card">

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px',
            marginBottom: '18px',
          }}
        >
          <h2 style={{ margin: 0 }}>
            All Products ({filtered.length})
          </h2>
        </div>

        {/* LOADING */}
        {loading ? (
          <p className="form-hint">
            Loading your products...
          </p>

        ) : loadError ? (

          <div>
            <p style={{ color: '#b91c1c' }}>
              {loadError}
            </p>

            <button
              type="button"
              className="cancel-btn"
              onClick={() => fetchProducts(true)}
            >
              Try Again
            </button>
          </div>

        ) : filtered.length === 0 ? (

          <div style={{ padding: '20px 0' }}>
            <p className="form-hint">
              {search
                ? 'No products match your search.'
                : 'No products found. Add your first product to get started.'}
            </p>

            {!search && (
              <Link
                to="/admin/products/new"
                className="save-product-btn"
                style={{
                  display: 'inline-block',
                  width: 'auto',
                  textDecoration: 'none',
                  padding: '10px 16px',
                  marginTop: '10px',
                }}
              >
                + Add Your First Product
              </Link>
            )}
          </div>

        ) : (

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
            }}
          >
            {filtered.map(product => {
              const thumb = getProductImage(product);

              const totalStock = getTotalStock(product);

              const isPublished = product.status === 'published';

              const isBusy = busyProductId === product.id;

              return (
                <div
                  key={product.id}
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '14px',
                    padding: '14px',
                    border: '1px solid #eee',
                    borderRadius: '8px',
                    background: '#fff',
                  }}
                >

                  {/* PRODUCT DETAILS */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '14px',
                      minWidth: '220px',
                      flex: '1',
                    }}
                  >
                    {thumb ? (
                      <img
                        src={thumb}
                        alt={product.name}
                        loading="lazy"
                        style={{
                          width: '65px',
                          height: '78px',
                          objectFit: 'cover',
                          borderRadius: '5px',
                          background: '#f7f7f7',
                          flexShrink: 0,
                        }}
                      />
                    ) : (
                      <div
                        style={{
                          width: '65px',
                          height: '78px',
                          borderRadius: '5px',
                          background: '#f3f3f3',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '11px',
                          color: '#888',
                          flexShrink: 0,
                        }}
                      >
                        No Image
                      </div>
                    )}

                    <div style={{ minWidth: 0 }}>
                      <strong
                        style={{
                          fontSize: '14px',
                          display: 'block',
                          marginBottom: '5px',
                        }}
                      >
                        {product.name}
                      </strong>

                      <div className="form-hint">
                        Rs. {Number(product.price).toLocaleString('en-PK')}
                      </div>

                      {product.compare_at_price && (
                        <div className="form-hint">
                          Compare: Rs. {Number(
                            product.compare_at_price
                          ).toLocaleString('en-PK')}
                        </div>
                      )}

                      <div className="form-hint">
                        {product.category?.name || 'Uncategorized'}
                        {' • '}
                        Stock: {totalStock}
                      </div>

                      {product.is_featured && (
                        <span
                          style={{
                            fontSize: '11px',
                            color: '#9a7435',
                            fontWeight: 600,
                          }}
                        >
                          ★ Featured
                        </span>
                      )}
                    </div>
                  </div>

                  {/* STATUS AND ACTIONS */}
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
                        padding: '5px 10px',
                        borderRadius: '999px',
                        fontSize: '12px',
                        fontWeight: 600,
                        background: isPublished
                          ? '#ecfdf5'
                          : product.status === 'archived'
                          ? '#f3f4f6'
                          : '#fffbeb',
                        color: isPublished
                          ? '#047857'
                          : product.status === 'archived'
                          ? '#555'
                          : '#b45309',
                      }}
                    >
                      {product.status || 'draft'}
                    </span>

                    <button
                      type="button"
                      className="cancel-btn"
                      onClick={() => handleTogglePublish(product)}
                      disabled={Boolean(busyProductId)}
                    >
                      {isBusy
                        ? 'Please wait...'
                        : isPublished
                        ? 'Unpublish'
                        : 'Publish'}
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
                      disabled={Boolean(busyProductId)}
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      className="remove-variant-btn"
                      style={{
                        padding: '10px 12px',
                        fontSize: '13px',
                      }}
                      onClick={() => handleDelete(product)}
                      disabled={Boolean(busyProductId)}
                    >
                      {isBusy ? 'Please wait...' : 'Delete'}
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
