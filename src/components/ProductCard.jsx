import { Link } from 'react-router-dom';
import './ProductCard.css';

function getFrontAndBackImages(product) {
  const list = Array.isArray(product?.product_images)
    ? [...product.product_images]
    : [];

  list.sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));

  const front =
    list.find((img) => img.view_type?.toLowerCase() === 'front')?.image_url ||
    list[0]?.image_url ||
    product?.image_url ||
    product?.image ||
    '';

  const back =
    list.find((img) => img.view_type?.toLowerCase() === 'back')?.image_url ||
    list.find((img) => img.image_url && img.image_url !== front)?.image_url ||
    product?.back_image_url ||
    '';

  return { front, back };
}

function getTotalStock(product) {
  if (!Array.isArray(product?.product_sizes) || product.product_sizes.length === 0) {
    return null;
  }
  return product.product_sizes.reduce(
    (sum, v) => sum + (Number(v.stock) || 0),
    0
  );
}

export default function ProductCard({ product }) {
  const { front, back } = getFrontAndBackImages(product);
  const totalStock = getTotalStock(product);
  const isSoldOut = totalStock !== null && totalStock <= 0;

  const price = Number(product?.price || 0);
  const compareAt = Number(product?.compare_at_price || 0);
  const hasDiscount = compareAt > price && price > 0;

  return (
    <article className="vayra-product-card">
      <Link to={`/product/${product.id}`} className="vayra-product-link">
        <div
          className={`vayra-product-img-wrap ${
            back ? 'has-back-image' : ''
          }`}
        >
          {front ? (
            <img
              src={front}
              alt={product.name}
              className="vayra-product-img vayra-product-img--front"
              loading="lazy"
            />
          ) : (
            <div className="vayra-product-img-empty">VAYRA WEARS</div>
          )}

          {back && (
            <img
              src={back}
              alt={`${product.name} back view`}
              className="vayra-product-img vayra-product-img--back"
              loading="lazy"
            />
          )}

          {isSoldOut && (
            <span className="vayra-sold-out-badge">SOLD OUT</span>
          )}
        </div>

        <div className="vayra-product-info">
          {product?.category?.name && (
            <span className="vayra-product-category">
              {product.category.name}
            </span>
          )}

          <h3 className="vayra-product-title">{product.name}</h3>

          <div className="vayra-product-price-row">
            <span className="vayra-product-price">
              Rs. {price.toLocaleString('en-PK')}
            </span>

            {hasDiscount && (
              <span className="vayra-product-compare">
                Rs. {compareAt.toLocaleString('en-PK')}
              </span>
            )}
          </div>
        </div>
      </Link>
    </article>
  );
}