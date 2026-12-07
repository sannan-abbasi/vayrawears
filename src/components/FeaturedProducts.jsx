
import { ArrowUpRight } from 'lucide-react';
import products from '../data/products';

function FeaturedProducts() {
  return (
    <section className="featured-section" id="featured-products">

      <div className="section-heading">
        <div>
          <span className="eyebrow">CURATED FOR YOU</span>
          <h2>New <i>Arrivals</i></h2>
          <p>Pieces you'll reach for, season after season.</p>
        </div>

        <a href="#featured-products" className="view-all">
          EXPLORE ALL
          <ArrowUpRight size={16} />
        </a>
      </div>

      <div className="product-grid">
        {products.map((product) => (
          <article className="product-card" key={product.id}>

            <div className="product-image">
              <img src={product.image} alt={product.name} />

              {product.badge && (
                <span className="product-badge">
                  {product.badge}
                </span>
              )}

              <button className="product-discover">
                DISCOVER PIECE
                <ArrowUpRight size={15} />
              </button>
            </div>

            <div className="product-info">
              <div>
                <span className="product-category">
                  {product.category}
                </span>
                <h3>{product.name}</h3>
              </div>

              <span className="product-price">
                Rs. {product.price.toLocaleString('en-PK')}
              </span>
            </div>

          </article>
        ))}
      </div>

      <div className="collection-bottom">
        <span>VAYRA WEARS</span>
        <span>TIMELESS BY DESIGN</span>
      </div>

    </section>
  );
}

export default FeaturedProducts;
