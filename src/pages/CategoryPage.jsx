import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import gsap from 'gsap';
import Navbar from '../components/Navbar';
import CategorySlider from '../components/CategorySlider';
import Footer from './Footer';
import { supabase } from '../lib/supabase';

function slugify(text = '') {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function getFrontImage(product) {
  const imgs = Array.isArray(product.product_images)
    ? [...product.product_images].sort(
        (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)
      )
    : [];
  const front = imgs.find((i) => i.view_type?.toLowerCase() === 'front');
  return (
    front?.image_url ||
    imgs[0]?.image_url ||
    product.image_url ||
    product.image ||
    ''
  );
}

export default function CategoryPage() {
  const { slug } = useParams();
  const pageRef = useRef(null);

  const [categoryTitle, setCategoryTitle] = useState(
    (slug || 'Collection').replace(/-/g, ' ')
  );
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadCategoryProducts() {
      setLoading(true);
      try {
        const [catRes, prodRes] = await Promise.all([
          supabase.from('categories').select('*'),
          supabase
            .from('products')
            .select(
              '*, categories(id, name, slug), product_images(image_url, view_type, sort_order)'
            )
            .eq('status', 'published'),
        ]);

        if (!active) return;

        const allCategories = catRes.data || [];
        const matchedCat = allCategories.find((c) => {
          const catSlug = c.slug || slugify(c.name || c.title || '');
          return catSlug === slug || String(c.id) === String(slug);
        });

        setCategoryTitle(
          matchedCat?.name ||
            matchedCat?.title ||
            (slug || 'Collection').replace(/-/g, ' ')
        );

        const allProducts = prodRes.data || [];
        const filtered = allProducts.filter((p) => {
          const pCatSlug =
            p.categories?.slug || slugify(p.categories?.name || '');
          if (matchedCat && String(p.category_id) === String(matchedCat.id)) {
            return true;
          }
          if (pCatSlug && pCatSlug === slug) {
            return true;
          }
          return slugify(p.name || '').includes(slug || '');
        });

        setProducts(filtered);
      } catch {
        if (active) setProducts([]);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadCategoryProducts();
    window.scrollTo({ top: 0, behavior: 'smooth' });

    return () => {
      active = false;
    };
  }, [slug]);

  useEffect(() => {
    if (loading) return;
    const ctx = gsap.context(() => {
      gsap.from('.cat-page-reveal', {
        y: 22,
        opacity: 0,
        duration: 0.75,
        stagger: 0.08,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });
    }, pageRef);

    return () => ctx.revert();
  }, [loading, slug]);

  return (
    <>
      <Navbar />
      <CategorySlider />

      <main
        ref={pageRef}
        style={{
          maxWidth: '1320px',
          margin: '0 auto',
          padding: '40px 28px 84px',
          color: '#171717',
        }}
      >
        <Link
          to="/"
          className="cat-page-reveal"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            fontSize: '11px',
            letterSpacing: '0.18em',
            textTransform: 'uppercase',
            textDecoration: 'none',
            color: '#6A6358',
            marginBottom: '22px',
          }}
        >
          <ArrowLeft size={14} />
          ALL PIECES
        </Link>

        <div
          className="cat-page-reveal"
          style={{
            paddingBottom: '24px',
            borderBottom: '1px solid #E5E0D5',
            marginBottom: '36px',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'baseline',
            gap: '12px',
          }}
        >
          <div>
            <span
              style={{
                display: 'block',
                fontSize: '10.5px',
                letterSpacing: '0.24em',
                textTransform: 'uppercase',
                color: '#7A6F5D',
                marginBottom: '8px',
              }}
            >
              VAYRA WEARS • CATEGORY
            </span>
            <h1
              style={{
                margin: 0,
                fontFamily: 'Georgia, "Times New Roman", serif',
                fontSize: 'clamp(30px, 3.8vw, 44px)',
                fontWeight: 400,
                textTransform: 'capitalize',
              }}
            >
              {categoryTitle}
            </h1>
          </div>

          <span
            style={{
              fontSize: '11px',
              letterSpacing: '0.2em',
              textTransform: 'uppercase',
              color: '#6A6358',
            }}
          >
            {loading
              ? 'LOADING...'
              : `${products.length} ${products.length === 1 ? 'PIECE' : 'PIECES'}`}
          </span>
        </div>

        {loading ? (
          <p style={{ color: '#6A6358', fontSize: '14px' }}>
            Loading collection...
          </p>
        ) : products.length === 0 ? (
          <div
            className="cat-page-reveal"
            style={{
              padding: '48px 24px',
              background: '#F7F5F0',
              border: '1px solid #E5E0D5',
              textAlign: 'center',
            }}
          >
            <p
              style={{
                margin: '0 0 18px',
                fontFamily: 'Georgia, "Times New Roman", serif',
                fontSize: '20px',
              }}
            >
              No published pieces in this category yet.
            </p>
            <Link
              to="/"
              style={{
                display: 'inline-block',
                padding: '12px 24px',
                background: '#171717',
                color: '#FCFBF8',
                textDecoration: 'none',
                fontSize: '11px',
                letterSpacing: '0.2em',
                textTransform: 'uppercase',
              }}
            >
              BROWSE ALL PRODUCTS
            </Link>
          </div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
              gap: '28px',
            }}
          >
            {products.map((item) => {
              const img = getFrontImage(item);
              const price = Number(item.price || item.sale_price || 0);

              return (
                <Link
                  key={item.id}
                  to={`/product/${item.id}`}
                  className="cat-page-reveal"
                  style={{
                    textDecoration: 'none',
                    color: '#171717',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px',
                  }}
                >
                  <div
                    style={{
                      aspectRatio: '3 / 4',
                      background: '#F4F1EA',
                      border: '1px solid #EAE5DA',
                      overflow: 'hidden',
                    }}
                  >
                    {img && (
                      <img
                        src={img}
                        alt={item.name}
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          display: 'block',
                        }}
                      />
                    )}
                  </div>

                  <div>
                    <div
                      style={{
                        fontFamily: 'Georgia, "Times New Roman", serif',
                        fontSize: '17px',
                        marginBottom: '4px',
                      }}
                    >
                      {item.name}
                    </div>
                    <div
                      style={{
                        fontSize: '13.5px',
                        color: '#5A554C',
                      }}
                    >
                      Rs. {price.toLocaleString()}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </main>

      <Footer />
    </>
  );
}