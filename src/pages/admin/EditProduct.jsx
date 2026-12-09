
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import './AddProduct.css';

const AVAILABLE_SIZES = [
  'Free Size',
  'S',
  'M',
  'L',
  'XL',
  'XXL',
];

export default function EditProduct() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [compareAtPrice, setCompareAtPrice] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [fabric, setFabric] = useState('');
  const [status, setStatus] = useState('draft');
  const [featured, setFeatured] = useState(false);

  const [existingImages, setExistingImages] = useState([]);
  const [frontImage, setFrontImage] = useState(null);
  const [backImage, setBackImage] = useState(null);

  const [variants, setVariants] = useState([]);

  // LOAD PRODUCT AND CATEGORIES
  useEffect(() => {
    let active = true;

    async function loadProduct() {
      setLoading(true);

      try {
        const [
          { data: cats, error: catErr },
          { data: prod, error: prodErr },
        ] = await Promise.all([
          supabase
            .from('categories')
            .select('id, name')
            .order('name'),

          supabase
            .from('products')
            .select(`
              *,
              product_images(id, image_url, view_type, sort_order),
              product_sizes(id, size, color, stock, sku)
            `)
            .eq('id', id)
            .single(),
        ]);

        if (catErr) throw catErr;
        if (prodErr) throw prodErr;

        if (!active) return;

        setCategories(cats || []);

        setName(prod.name || '');
        setDescription(prod.description || '');
        setPrice(prod.price ?? '');
        setCompareAtPrice(prod.compare_at_price ?? '');
        setCategoryId(prod.category_id || '');
        setFabric(prod.fabric || '');
        setStatus(prod.status || 'draft');
        setFeatured(Boolean(prod.is_featured));

        const images = prod.product_images || [];

        setExistingImages(images);

        const savedVariants = (prod.product_sizes || []).map(v => ({
          id: v.id,
          size: v.size || 'Free Size',
          color: v.color || 'Default',
          stock: v.stock ?? 0,
          sku: v.sku || '',
        }));

        // Support older products without size records.
        setVariants(
          savedVariants.length
            ? savedVariants
            : [{
                size: 'Free Size',
                color: 'Default',
                stock: 0,
                sku: '',
              }]
        );

      } catch (err) {
        console.error('Load product error:', err);

        alert(`Failed to load product: ${err.message}`);

        navigate('/admin/products');
      } finally {
        if (active) setLoading(false);
      }
    }

    if (id) {
      loadProduct();
    }

    return () => {
      active = false;
    };
  }, [id, navigate]);

  // UPDATE VARIANT
  function updateVariant(index, field, value) {
    setVariants(current =>
      current.map((variant, i) =>
        i === index
          ? { ...variant, [field]: value }
          : variant
      )
    );
  }

  // ADD VARIANT
  function addVariant() {
    setVariants(current => [
      ...current,
      {
        size: 'S',
        color: 'Black',
        stock: 0,
        sku: '',
      },
    ]);
  }

  // REMOVE VARIANT
  function removeVariant(index) {
    setVariants(current =>
      current.filter((_, i) => i !== index)
    );
  }

  // UPLOAD IMAGE
  async function uploadImage(file, viewType) {
    const extension =
      file.name.split('.').pop()?.toLowerCase() || 'jpg';

    const filePath =
      `${id}/${viewType}-${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 8)}.${extension}`;

    const { error } = await supabase.storage
      .from('product-images')
      .upload(filePath, file, {
        cacheControl: '31536000',
        upsert: false,
        contentType: file.type || 'image/jpeg',
      });

    if (error) throw error;

    const { data } = supabase.storage
      .from('product-images')
      .getPublicUrl(filePath);

    return data.publicUrl;
  }

  // SAVE OR REPLACE AN IMAGE
  async function saveProductImage(file, viewType) {
    if (!file) return;

    const imageUrl = await uploadImage(file, viewType);

    const existingImage = existingImages.find(
      image => image.view_type === viewType
    );

    if (existingImage) {
      const { error } = await supabase
        .from('product_images')
        .update({
          image_url: imageUrl,
        })
        .eq('id', existingImage.id);

      if (error) throw error;

    } else {
      const { error } = await supabase
        .from('product_images')
        .insert({
          product_id: id,
          image_url: imageUrl,
          view_type: viewType,
          sort_order: viewType === 'front' ? 0 : 1,
        });

      if (error) throw error;
    }
  }

  // SAVE VARIANTS
  async function saveVariants() {
    const { error: deleteError } = await supabase
      .from('product_sizes')
      .delete()
      .eq('product_id', id);

    if (deleteError) throw deleteError;

    const { error: insertError } = await supabase
      .from('product_sizes')
      .insert(
        variants.map(variant => ({
          product_id: id,
          size: variant.size.trim(),
          color: variant.color.trim(),
          stock: Number(variant.stock),
          sku: variant.sku.trim() || null,
        }))
      );

    if (insertError) throw insertError;
  }

  // VALIDATION
  function validateForm() {
    if (!name.trim()) {
      alert('Please enter a product name.');
      return false;
    }

    if (
      price === '' ||
      !Number.isFinite(Number(price)) ||
      Number(price) <= 0
    ) {
      alert('Please enter a valid product price.');
      return false;
    }

    if (
      compareAtPrice !== '' &&
      (
        !Number.isFinite(Number(compareAtPrice)) ||
        Number(compareAtPrice) < 0
      )
    ) {
      alert('Please enter a valid compare-at price.');
      return false;
    }

    if (variants.length === 0) {
      alert('Please add at least one size or Free Size variant.');
      return false;
    }

    const invalidVariant = variants.some(variant => {
      const stock = Number(variant.stock);

      return (
        !variant.size?.trim() ||
        !variant.color?.trim() ||
        variant.stock === '' ||
        !Number.isInteger(stock) ||
        stock < 0
      );
    });

    if (invalidVariant) {
      alert('Please check all size, color and stock values.');
      return false;
    }

    return true;
  }

  // SAVE CHANGES
  async function handleSubmit(e) {
    e.preventDefault();

    if (saving || !validateForm()) return;

    setSaving(true);

    try {
      // Update product details.
      const productUpdate = supabase
        .from('products')
        .update({
          name: name.trim(),
          description: description.trim(),
          price: Number(price),

          compare_at_price: compareAtPrice
            ? Number(compareAtPrice)
            : null,

          category_id: categoryId || null,
          fabric: fabric.trim(),
          status,
          is_featured: featured,
        })
        .eq('id', id);

      // Upload changed images simultaneously.
      const imageTasks = [];

      if (frontImage) {
        imageTasks.push(
          saveProductImage(frontImage, 'front')
        );
      }

      if (backImage) {
        imageTasks.push(
          saveProductImage(backImage, 'back')
        );
      }

      // Save product, images and variants concurrently.
      const [productResult, ...otherResults] = await Promise.all([
        productUpdate,
        ...imageTasks,
        saveVariants(),
      ]);

      if (productResult.error) {
        throw productResult.error;
      }

      for (const result of otherResults) {
        if (result?.error) {
          throw result.error;
        }
      }

      alert('Product updated successfully!');

      navigate('/admin/products');

    } catch (err) {
      console.error('Update product error:', err);

      alert(`Failed to update product: ${err.message}`);

    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="add-product-page">
        <p className="form-hint">Loading product...</p>
      </div>
    );
  }

  const currentFront =
    existingImages.find(i => i.view_type === 'front')?.image_url || '';

  const currentBack =
    existingImages.find(i => i.view_type === 'back')?.image_url || '';

  return (
    <div className="add-product-page">

      {/* HEADER */}
      <div className="add-product-header">
        <div>
          <h1>Edit Product</h1>
          <p>
            Update product details, publishing status, images and variants.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('/admin/products')}
          className="cancel-btn"
          disabled={saving}
        >
          Back to Products
        </button>
      </div>

      <form onSubmit={handleSubmit}>

        <div className="add-product-grid">

          {/* MAIN CONTENT */}
          <div className="add-product-main">

            {/* BASIC INFORMATION */}
            <section className="product-form-card">
              <h2>Basic Information</h2>

              <label>Product Name *</label>

              <input
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="Enter product name"
                required
                disabled={saving}
              />

              <label>Description</label>

              <textarea
                value={description}
                onChange={e => setDescription(e.target.value)}
                rows="5"
                placeholder="Describe your product..."
                disabled={saving}
              />

              <label>Fabric</label>

              <input
                value={fabric}
                onChange={e => setFabric(e.target.value)}
                placeholder="e.g. Khaadi"
                disabled={saving}
              />
            </section>

            {/* PRODUCT IMAGES */}
            <section className="product-form-card">
              <h2>Product Images</h2>

              <p className="form-hint">
                Leave file inputs empty to keep current uploaded images.
              </p>

              <div className="image-upload-grid">

                <div>
                  <label>Front Image</label>

                  <input
                    type="file"
                    accept="image/*"
                    onChange={e =>
                      setFrontImage(e.target.files?.[0] || null)
                    }
                    disabled={saving}
                  />

                  {(frontImage || currentFront) && (
                    <img
                      className="image-preview"
                      src={
                        frontImage
                          ? URL.createObjectURL(frontImage)
                          : currentFront
                      }
                      alt="Front preview"
                    />
                  )}
                </div>

                <div>
                  <label>Back Image</label>

                  <input
                    type="file"
                    accept="image/*"
                    onChange={e =>
                      setBackImage(e.target.files?.[0] || null)
                    }
                    disabled={saving}
                  />

                  {(backImage || currentBack) && (
                    <img
                      className="image-preview"
                      src={
                        backImage
                          ? URL.createObjectURL(backImage)
                          : currentBack
                      }
                      alt="Back preview"
                    />
                  )}
                </div>

              </div>
            </section>

            {/* SIZES AND INVENTORY */}
            <section className="product-form-card">

              <div className="variants-heading">
                <div>
                  <h2>Sizes & Inventory</h2>

                  <p className="form-hint">
                    Select Free Size for shawls or clothing sizes for
                    hoodies, jackets and coats.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={addVariant}
                  className="add-variant-btn"
                  disabled={saving}
                >
                  + Add Variant
                </button>
              </div>

              {variants.map((variant, index) => {

                // Preserve any existing custom size.
                const sizeOptions = [
                  ...new Set([
                    ...AVAILABLE_SIZES,
                    variant.size,
                  ]),
                ];

                return (
                  <div className="variant-row" key={index}>

                    <select
                      value={variant.size}
                      onChange={e =>
                        updateVariant(index, 'size', e.target.value)
                      }
                      disabled={saving}
                    >
                      {sizeOptions.map(size => (
                        <option key={size} value={size}>
                          {size}
                        </option>
                      ))}
                    </select>

                    <input
                      value={variant.color}
                      onChange={e =>
                        updateVariant(index, 'color', e.target.value)
                      }
                      placeholder="Color"
                      disabled={saving}
                    />

                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={variant.stock}
                      onChange={e =>
                        updateVariant(index, 'stock', e.target.value)
                      }
                      placeholder="Stock"
                      disabled={saving}
                    />

                    <input
                      value={variant.sku}
                      onChange={e =>
                        updateVariant(index, 'sku', e.target.value)
                      }
                      placeholder="SKU (optional)"
                      disabled={saving}
                    />

                    <button
                      type="button"
                      onClick={() => removeVariant(index)}
                      className="remove-variant-btn"
                      disabled={saving}
                      title="Remove variant"
                    >
                      ×
                    </button>

                  </div>
                );
              })}

              {variants.length === 0 && (
                <p className="form-hint">
                  No variants. Add at least one variant to continue.
                </p>
              )}

            </section>

          </div>

          {/* SIDEBAR */}
          <div className="add-product-sidebar">

            {/* PUBLISHING */}
            <section className="product-form-card">
              <h2>Publishing</h2>

              <label>Status</label>

              <select
                value={status}
                onChange={e => setStatus(e.target.value)}
                disabled={saving}
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="archived">Archived</option>
              </select>

              <label className="featured-label">
                <input
                  type="checkbox"
                  checked={featured}
                  onChange={e => setFeatured(e.target.checked)}
                  disabled={saving}
                />

                Featured Product
              </label>
            </section>

            {/* PRICING */}
            <section className="product-form-card">
              <h2>Pricing</h2>

              <label>Regular Price (Rs.) *</label>

              <input
                type="number"
                min="0"
                step="0.01"
                value={price}
                onChange={e => setPrice(e.target.value)}
                required
                disabled={saving}
              />

              <label>Compare at Price (Rs.)</label>

              <input
                type="number"
                min="0"
                step="0.01"
                value={compareAtPrice}
                onChange={e => setCompareAtPrice(e.target.value)}
                disabled={saving}
              />
            </section>

            {/* CATEGORY */}
            <section className="product-form-card">
              <h2>Category</h2>

              <label>Select Category</label>

              <select
                value={categoryId}
                onChange={e => setCategoryId(e.target.value)}
                disabled={saving}
              >
                <option value="">Select category</option>

                {categories.map(category => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </section>

            {/* SAVE BUTTON */}
            <button
              type="submit"
              className="save-product-btn"
              disabled={saving}
            >
              {saving ? 'Updating Product...' : 'Save Changes'}
            </button>

            {saving && (
              <p className="form-hint">
                Saving product information and uploading images.
                Please don't close this page.
              </p>
            )}

          </div>

        </div>

      </form>

    </div>
  );
}
