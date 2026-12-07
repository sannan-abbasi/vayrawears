import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';

import { supabase } from '../lib/supabase';
import './Shop.css';

function getCategoryName(product) {
  const category = product.category;

  if (!category) return 'Uncategorized';

  return category.name || category.title || 'Uncategorized';
}

function getCategorySlug(category) {
  return (
    category.slug ||
    category.name?.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-') ||
    category.id
  );
}

function getMainCategory(categoryName) {
  const name = categoryName.toLowerCase();

  if (name.includes('shawl')) return 'SHAWLS';
  if (name.includes('coat') || name.includes('jacket')) return 'COATS';
  if (name.includes('hoodie')) return 'HOODIES';

  return 'OTHER';
}

function Shop() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('featured');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const category = searchParams.get('category') || 'ALL';
  const subcategory = searchParams.get('subcategory') || 'ALL';

  useEffect(() => {
    async function fetchShopData() {
      setLoading(true);
      setError('');

      try {
        const [productsResult, categoriesResult] = await Promise.all([
          supabase
            .from('products')
            .select(`
              *,
              category:categories(*),
              product_images(image_url, view_type, sort_order)
            `)
            .eq('status', 'published')
            .order('created_at', { ascending: false }),

          supabase
            .from('categories')
            .select('*')
            .order('name', { ascending: true }),
        ]);

        if (productsResult.error) throw productsResult.error;
        if (categoriesResult.error) throw categoriesResult.error;

        const formattedProducts = (productsResult.data || []).map((product) => {
          const images = [...(product.product_images || [])].sort(
            (a, b) => (a.sort_order || 0) - (b.sort_order || 0)
          );

          const frontImage =
            images.find((image) => image.view_type === 'front') ||
            images[0];

          const backImage =
            images.find((image) => image.view_type === 'back') ||
            images.find(
              (image) => image.image_url && image.image_url !== frontImage?.image_url
            );

          return {
            ...product,
            image: frontImage?.image_url || '',
            backImage: backImage?.image_url || '',
            categoryName: getCategoryName(product),
            categorySlug: product.category
              ? getCategorySlug(product.category)
              : 'uncategorized',
          };
        });

        setProducts(formattedProducts);
        setCategories(categoriesResult.data || []);
      } catch (err) {
        console.error('Shop loading error:', err);
        setError(err.message || 'Could not load products.');
      } finally {
        setLoading(false);
      }
    }

    fetchShopData();
  }, []);

  const updateFilters = (updates) => {
    const params = new URLSearchParams(searchParams);

    Object.entries(updates).forEach(([key, value]) => {
      if (!value || value === 'ALL') {
        params.delete(key);
      } else {
        params.set(key, value);
      }
    });

    setSearchParams(params);
  };

  const filteredProducts = useMemo(() => {
    let result = [...products];

    if (category !== 'ALL') {
      result = result.filter(
        (product) => getMainCategory(product.categoryName) === category
      );
    }

    if (subcategory !== 'ALL') {
      result = result.filter(
        (product) => product.categorySlug === subcategory
      );
    }

    if (search.trim()) {
      const term = search.toLowerCase();

      result = result.filter((product) =>
        [
          product.name,
          product.categoryName,
          product.description,
          product.fabric,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
          .includes(term)
      );
    }

    if (sort === 'low') {
      result.sort((a, b) => Number(a.price) - Number(b.price));
    }

    if (sort === 'high') {
      result.sort((a, b) => Number(b.price) - Number(a.price));
    }

    if (sort === 'name') {
      result.sort((a, b) => a.name.localeCompare(b.name));
    }

    return result;
  }, [products, category, subcategory, search, sort]);

  const clearFilters = () => {
    setSearch('');
    setSort('featured');
    setSearchParams({});
  };

  return (
    <section className="shop-section">
      <div className="shop-toolbar">
        <div className="shop-search">
          <Search size={18} />

          <input
            type="text"
            placeholder="Search shawls, coats, hoodies..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          {search && (
            <button onClick={() => setSearch('')} type="button">
              <X size={17} />
            </button>
          )}
        </div>

        <div className="shop-filters">
          <label className="shop-filter">
            <SlidersHorizontal size={16} />

            <select
              value={category}
              onChange={(e) =>
                updateFilters({
                  category: e.target.value,
                  subcategory: 'ALL',
                })
              }
            >
              <option value="ALL">All Categories</option>
              <option value="SHAWLS">Shawls</option>
              <option value="COATS">Coats & Jackets</option>
              <option value="HOODIES">Hoodies</option>
              <option value="OTHER">Other</option>
            </select>
          </label>

          <label className="shop-filter">
            <select
              value={subcategory}
              onChange={(e) =>
                updateFilters({ subcategory: e.target.value })
              }
            >
              <option value="ALL">All Types</option>

              {categories.map((item) => (
                <option
                  key={item.id}
                  value={getCategorySlug(item)}
                >
                  {item.name || item.title}
                </option>
              ))}
            </select>
          </label>

          <label className="shop-sort">
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
            >
              <option value="featured">Featured</option>
              <option value="low">Price: Low to High</option>
              <option value="high">Price: High to Low</option>
              <option value="name">Name: A-Z</option>
            </select>
          </label>
        </div>
      </div>

      <div className="shop-results">
        <span>
          {loading ? 'LOADING PRODUCTS...' : `${filteredProducts.length} PRODUCTS`}
        </span>

        {(category !== 'ALL' || subcategory !== 'ALL' || search) && (
          <button onClick={clearFilters} type="button">
            CLEAR FILTERS <X size={13} />
          </button>
        )}
      </div>

      {loading && (
        <div className="shop-empty">
          <p>Loading VAYRA collection...</p>
        </div>
      )}

      {error && !loading && (
        <div className="shop-empty">
          <h3>Unable to load products</h3>
          <p>{error}</p>
        </div>
      )}

      {!loading && !error && (
        <>
          <div className="shop-product-grid">
            {filteredProducts.map((product) => {
              const hasSale =
                product.compare_at_price &&
                Number(product.compare_at_price) > Number(product.price);

              return (
                <Link
                  to={`/product/${product.id}`}
                  className={`shop-product-card ${
                    product.backImage ? 'has-back-image' : ''
                  }`}
                  key={product.id}
                >
                  <div className="shop-product-image">
                    {product.image ? (
                      <img
                        src={product.image}
                        alt={product.name}
                        className="shop-img-front"
                        loading="lazy"
                      />
                    ) : (
                      <div className="shop-no-image">
                        Image coming soon
                      </div>
                    )}

                    {product.backImage && (
                      <img
                        src={product.backImage}
                        alt={`${product.name} back view`}
                        className="shop-img-back"
                        loading="lazy"
                      />
                    )}

                    {(product.badge || hasSale) && (
                      <span className="shop-product-badge">
                        {product.badge || 'SALE'}
                      </span>
                    )}

                    <span className="shop-quick-view">
                      VIEW PRODUCT
                    </span>
                  </div>

                  <div className="shop-product-details">
                    <div>
                      <span className="shop-product-category">
                        {product.categoryName}
                      </span>

                      <h3>{product.name}</h3>
                    </div>

                    <p>
                      Rs. {Number(product.price).toLocaleString('en-PK')}
                      {hasSale && (
                        <span
                          className="shop-compare-price"
                          style={{
                            textDecoration: 'line-through',
                            opacity: 0.6,
                            marginLeft: '8px',
                            fontSize: '0.9em',
                          }}
                        >
                          Rs. {Number(product.compare_at_price).toLocaleString('en-PK')}
                        </span>
                      )}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>

          {filteredProducts.length === 0 && (
            <div className="shop-empty">
              <h3>No products found</h3>
              <p>Try a different category or search term.</p>

              <button onClick={clearFilters} type="button">
                CLEAR FILTERS
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}

export default Shop;