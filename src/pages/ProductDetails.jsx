import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Minus, Plus, ShoppingBag, ArrowLeft } from 'lucide-react';
import { supabase } from '../lib/supabase';

function ProductDetails() {
  const { id } = useParams();

  const [product, setProduct] = useState(null);
  const [images, setImages] = useState([]);
  const [variants, setVariants] = useState([]);
  const [activeImage, setActiveImage] = useState('');
  const [selectedVariantIndex, setSelectedVariantIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function fetchProduct() {
      setLoading(true);
      setError('');

      try {
        const { data, error: fetchError } = await supabase
          .from('products')
          .select(`
            *,
            category:categories(*),
            product_images(image_url, view_type, sort_order),
            product_sizes(id, size, color, stock, sku)
          `)
          .eq('id', id)
          .eq('status', 'published')
          .single();

        if (fetchError) throw fetchError;

        const sortedImages = [...(data.product_images || [])].sort(
          (a, b) => (a.sort_order || 0) - (b.sort_order || 0)
        );

        const frontImg =
          sortedImages.find((img) => img.view_type === 'front') ||
          sortedImages[0];

        const orderedImages = frontImg
          ? [
              frontImg,
              ...sortedImages.filter(
                (img) => img.image_url !== frontImg.image_url
              ),
            ]
          : [];

        const productVariants = data.product_sizes || [];
        const firstAvailableIndex = Math.max(
          0,
          productVariants.findIndex((v) => Number(v.stock) > 0)
        );

        setProduct({
          ...data,
          categoryName:
            data.category?.name || data.category?.title || 'Uncategorized',
        });
        setImages(orderedImages);
        setVariants(productVariants);
        setActiveImage(orderedImages[0]?.image_url || '');
        setSelectedVariantIndex(firstAvailableIndex);
        setQuantity(1);
      } catch (err) {
        console.error('Product details loading error:', err);
        setError(err.message || 'Product not found.');
        setProduct(null);
      } finally {
        setLoading(false);
      }
    }

    if (id) {
      fetchProduct();
    }
  }, [id]);

  if (loading) {
    return (
      <section className="product-details-page">
        <div className="product-not-found">
          <p>Loading product details...</p>
        </div>
      </section>
    );
  }

  if (error || !product) {
    return (
      <div className="product-not-found">
        <h2>Product not found</h2>
        <Link to="/">Return to shop</Link>
      </div>
    );
  }

  const selectedVariant = variants[selectedVariantIndex] || null;
  const selectedSize = selectedVariant?.size || 'Standard';
  const selectedColor = selectedVariant?.color || product.color || '';

  const totalStock =
    variants.length > 0
      ? variants.reduce((sum, v) => sum + (Number(v.stock) || 0), 0)
      : null;

  const currentStock = selectedVariant
    ? Number(selectedVariant.stock) || 0
    : totalStock;

  const isOutOfStock = currentStock !== null && currentStock <= 0;

  const hasSale =
    product.compare_at_price &&
    Number(product.compare_at_price) > Number(product.price);

  const handleSelectVariant = (index) => {
    setSelectedVariantIndex(index);
    setQuantity(1);
  };

  const addToBag = () => {
    if (isOutOfStock) return;

    const existingCart = JSON.parse(
      localStorage.getItem('vayra-cart') || '[]'
    );

    const existingItem = existingCart.find(
      (item) =>
        item.id === product.id &&
        item.size === selectedSize &&
        item.color === selectedColor
    );

    if (existingItem) {
      const nextQty = existingItem.quantity + quantity;
      existingItem.quantity =
        currentStock !== null ? Math.min(currentStock, nextQty) : nextQty;
    } else {
      existingCart.push({
        id: product.id,
        variantId: selectedVariant?.id || null,
        sku: selectedVariant?.sku || null,
        name: product.name,
        price: Number(product.price),
        image: images[0]?.image_url || '',
        category: product.categoryName,
        color: selectedColor,
        size: selectedSize,
        quantity,
      });
    }

    localStorage.setItem('vayra-cart', JSON.stringify(existingCart));
    window.dispatchEvent(new Event('storage'));

    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  return (
    <section className="product-details-page">
      <Link to="/" className="back-to-shop">
        <ArrowLeft size={15} />
        BACK TO SHOP
      </Link>

      <div className="product-details-layout">
        <div className="product-gallery">
          <div className="main-product-image">
            {activeImage ? (
              <img src={activeImage} alt={product.name} />
            ) : (
              <div className="shop-no-image">Image coming soon</div>
            )}
          </div>

          {images.length > 1 && (
            <div
              className="product-thumbnails"
              style={{
                display: 'flex',
                gap: '10px',
                marginTop: '12px',
              }}
            >
              {images.map((img, idx) => (
                <button
                  key={`${img.image_url}-${idx}`}
                  type="button"
                  onClick={() => setActiveImage(img.image_url)}
                  style={{
                    padding: 0,
                    border:
                      activeImage === img.image_url
                        ? '2px solid currentColor'
                        : '1px solid transparent',
                    opacity: activeImage === img.image_url ? 1 : 0.65,
                    cursor: 'pointer',
                    background: 'none',
                  }}
                >
                  <img
                    src={img.image_url}
                    alt={`${product.name} ${img.view_type || idx + 1}`}
                    style={{
                      width: '68px',
                      height: '84px',
                      objectFit: 'cover',
                      display: 'block',
                    }}
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="product-information">
          <span className="product-detail-category">
            {product.categoryName}
          </span>

          <h1>{product.name}</h1>

          <p className="detail-price">
            Rs. {Number(product.price).toLocaleString('en-PK')}
            {hasSale && (
              <span
                style={{
                  textDecoration: 'line-through',
                  opacity: 0.6,
                  marginLeft: '10px',
                  fontSize: '0.85em',
                }}
              >
                Rs. {Number(product.compare_at_price).toLocaleString('en-PK')}
              </span>
            )}
          </p>

          <div className="detail-divider" />

          {product.description && (
            <p className="detail-description">{product.description}</p>
          )}

          {product.fabric && (
            <div className="product-color">
              <span>FABRIC</span>
              <p>{product.fabric}</p>
            </div>
          )}

          {selectedColor && (
            <div className="product-color">
              <span>COLOR</span>
              <p>{selectedColor}</p>
            </div>
          )}

          {variants.length > 0 && (
            <div className="size-section">
              <div className="size-heading">
                <span>SELECT SIZE</span>
              </div>

              <div className="size-options">
                {variants.map((variant, index) => {
                  const variantStock = Number(variant.stock) || 0;
                  const soldOut = variantStock <= 0;

                  return (
                    <button
                      key={variant.id || `${variant.size}-${variant.color}-${index}`}
                      type="button"
                      disabled={soldOut}
                      className={
                        selectedVariantIndex === index ? 'selected' : ''
                      }
                      onClick={() => handleSelectVariant(index)}
                      title={
                        soldOut
                          ? `${variant.size} (${variant.color}) - Out of stock`
                          : `${variant.size} (${variant.color}) - ${variantStock} left`
                      }
                    >
                      {variant.size}
                      {variant.color ? ` - ${variant.color}` : ''}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="quantity-section">
            <span>
              QUANTITY
              {currentStock !== null && !isOutOfStock && (
                <small style={{ marginLeft: '8px', opacity: 0.7 }}>
                  ({currentStock} in stock)
                </small>
              )}
            </span>

            <div className="quantity-control">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                disabled={isOutOfStock}
              >
                <Minus size={14} />
              </button>

              <span>{quantity}</span>

              <button
                type="button"
                onClick={() =>
                  setQuantity((q) =>
                    currentStock !== null
                      ? Math.min(currentStock, q + 1)
                      : q + 1
                  )
                }
                aria-label="Increase quantity"
                disabled={isOutOfStock}
              >
                <Plus size={14} />
              </button>
            </div>
          </div>

          <button
            type="button"
            className="add-to-bag-button"
            onClick={addToBag}
            disabled={isOutOfStock}
          >
            <ShoppingBag size={17} />
            {isOutOfStock
              ? 'OUT OF STOCK'
              : added
              ? 'ADDED TO BAG'
              : 'ADD TO BAG'}
          </button>

          <div className="product-policies">
            <div>
              <span>DELIVERY</span>
              <p>Delivery across Pakistan.</p>
            </div>

            <div>
              <span>PAYMENT</span>
              <p>Cash on Delivery availability to be confirmed.</p>
            </div>

            <div>
              <span>PRODUCT</span>
              <p>For product assistance, contact our team.</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default ProductDetails;