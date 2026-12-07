import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import './AddProduct.css';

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

  useEffect(() => {
    async function loadProduct() {
      setLoading(true);
      try {
        const [{ data: cats, error: catErr }, { data: prod, error: prodErr }] =
          await Promise.all([
            supabase.from('categories').select('id, name').order('name'),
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

        setCategories(cats || []);
        setName(prod.name || '');
        setDescription(prod.description || '');
        setPrice(prod.price ?? '');
        setCompareAtPrice(prod.compare_at_price ?? '');
        setCategoryId(prod.category_id || '');
        setFabric(prod.fabric || '');
        setStatus(prod.status || 'draft');
        setFeatured(Boolean(prod.is_featured));
        setExistingImages(prod.product_images || []);
        setVariants(
          (prod.product_sizes || []).map((v) => ({
            id: v.id,
            size: v.size || 'M',
            color: v.color || 'Black',
            stock: v.stock ?? 0,
            sku: v.sku || '',
          }))
        );
      } catch (err) {
        console.error('Load product error:', err);
        alert(`Failed to load product: ${err.message}`);
        navigate('/admin/products');
      } finally {
        setLoading(false);
      }
    }

    if (id) loadProduct();
  }, [id, navigate]);

  function updateVariant(index, field, value) {
    setVariants((current) =>
      current.map((variant, i) =>
        i === index ? { ...variant, [field]: value } : variant
      )
    );
  }

  function addVariant() {
    setVariants((current) => [
      ...current,
      { size: 'S', color: 'Black', stock: 0, sku: '' },
    ]);
  }

  function removeVariant(index) {
    setVariants((current) => current.filter((_, i) => i !== index));
  }

  async function uploadImage(file, viewType) {
    const extension = file.name.split('.').pop();
    const filePath = `${id}/${viewType}-${Date.now()}.${extension}`;

    const { error } = await supabase.storage
      .from('product-images')
      .upload(filePath, file);

    if (error) throw error;

    const { data } = supabase.storage
      .from('product-images')
      .getPublicUrl(filePath);

    return data.publicUrl;
  }

  async function handleSubmit(e) {
    e.preventDefault();

    if (!name.trim() || price === '' || Number(price) < 0) {
      alert('Please enter a valid product name and price.');
      return;
    }

    if (variants.length === 0) {
      alert('Please keep at least one size variant.');
      return;
    }

    const invalidVariant = variants.some(
      (variant) =>
        !variant.size.trim() ||
        !variant.color.trim() ||
        variant.stock === '' ||
        Number(variant.stock) < 0 ||
        !Number.isInteger(Number(variant.stock))
    );

    if (invalidVariant) {
      alert('Please check all size, color, and whole-number stock values.');
      return;
    }

    setSaving(true);
    try {
      const { error: updateErr } = await supabase
        .from('products')
        .update({
          name: name.trim(),
          description,
          price: Number(price),
          compare_at_price: compareAtPrice ? Number(compareAtPrice) : null,
          category_id: categoryId || null,
          fabric,
          status,
          is_featured: featured,
        })
        .eq('id', id);

      if (updateErr) throw updateErr;

      if (frontImage) {
        const frontUrl = await uploadImage(frontImage, 'front');
        const existingFront = existingImages.find((i) => i.view_type === 'front');
        if (existingFront) {
          await supabase
            .from('product_images')
            .update({ image_url: frontUrl })
            .eq('id', existingFront.id);
        } else {
          await supabase.from('product_images').insert({
            product_id: id,
            image_url: frontUrl,
            view_type: 'front',
            sort_order: 0,
          });
        }
      }

      if (backImage) {
        const backUrl = await uploadImage(backImage, 'back');
        const existingBack = existingImages.find((i) => i.view_type === 'back');
        if (existingBack) {
          await supabase
            .from('product_images')
            .update({ image_url: backUrl })
            .eq('id', existingBack.id);
        } else {
          await supabase.from('product_images').insert({
            product_id: id,
            image_url: backUrl,
            view_type: 'back',
            sort_order: 1,
          });
        }
      }

      const { error: delSizesErr } = await supabase
        .from('product_sizes')
        .delete()
        .eq('product_id', id);

      if (delSizesErr) throw delSizesErr;

      const { error: insSizesErr } = await supabase
        .from('product_sizes')
        .insert(
          variants.map((variant) => ({
            product_id: id,
            size: variant.size.trim(),
            color: variant.color.trim(),
            stock: Number(variant.stock),
            sku: variant.sku.trim() || null,
          }))
        );

      if (insSizesErr) throw insSizesErr;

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
    existingImages.find((i) => i.view_type === 'front')?.image_url || '';
  const currentBack =
    existingImages.find((i) => i.view_type === 'back')?.image_url || '';

  return (
    <div className="add-product-page">
      <div className="add-product-header">
        <div>
          <h1>Edit Product</h1>
          <p>Update product details, publishing status, images, and variants.</p>
        </div>

        <button
          type="button"
          onClick={() => navigate('/admin/products')}
          className="cancel-btn"
        >
          Back to Products
        </button>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="add-product-grid">
          <div className="add-product-main">
            <section className="product-form-card">
              <h2>Basic Information</h2>

              <label>Product Name *</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />

              <label>Description</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows="5"
              />

              <label>Fabric</label>
              <input
                value={fabric}
                onChange={(e) => setFabric(e.target.value)}
              />
            </section>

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
                    onChange={(e) => setFrontImage(e.target.files?.[0] || null)}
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
                    onChange={(e) => setBackImage(e.target.files?.[0] || null)}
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

            <section className="product-form-card">
              <div className="variants-heading">
                <div>
                  <h2>Sizes & Inventory</h2>
                  <p className="form-hint">Update sizes, colors, and stock.</p>
                </div>

                <button
                  type="button"
                  onClick={addVariant}
                  className="add-variant-btn"
                >
                  + Add Variant
                </button>
              </div>

              {variants.map((variant, index) => (
                <div className="variant-row" key={index}>
                  <select
                    value={variant.size}
                    onChange={(e) =>
                      updateVariant(index, 'size', e.target.value)
                    }
                  >
                    {['S', 'M', 'L', 'XL', 'XXL'].map((size) => (
                      <option key={size} value={size}>
                        {size}
                      </option>
                    ))}
                  </select>

                  <input
                    value={variant.color}
                    onChange={(e) =>
                      updateVariant(index, 'color', e.target.value)
                    }
                    placeholder="Color"
                  />

                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={variant.stock}
                    onChange={(e) =>
                      updateVariant(index, 'stock', e.target.value)
                    }
                    placeholder="Stock"
                  />

                  <input
                    value={variant.sku}
                    onChange={(e) =>
                      updateVariant(index, 'sku', e.target.value)
                    }
                    placeholder="SKU (optional)"
                  />

                  <button
                    type="button"
                    onClick={() => removeVariant(index)}
                    className="remove-variant-btn"
                  >
                    ×
                  </button>
                </div>
              ))}
            </section>
          </div>

          <div className="add-product-sidebar">
            <section className="product-form-card">
              <h2>Publishing</h2>

              <label>Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="archived">Archived</option>
              </select>

              <label className="featured-label">
                <input
                  type="checkbox"
                  checked={featured}
                  onChange={(e) => setFeatured(e.target.checked)}
                />
                Featured Product
              </label>
            </section>

            <section className="product-form-card">
              <h2>Pricing</h2>

              <label>Regular Price (Rs.) *</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                required
              />

              <label>Compare at Price (Rs.)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={compareAtPrice}
                onChange={(e) => setCompareAtPrice(e.target.value)}
              />
            </section>

            <section className="product-form-card">
              <h2>Category</h2>

              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
              >
                <option value="">Select category</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </section>

            <button
              type="submit"
              className="save-product-btn"
              disabled={saving}
            >
              {saving ? 'Updating Product...' : 'Save Changes'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}