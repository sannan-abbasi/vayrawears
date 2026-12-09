
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import {
  saveAdminDraft,
  loadAdminDraft,
  clearAdminDraft
} from '../../lib/adminDraft'
import './AddProduct.css'

const DRAFT_ID = 'add-product-draft'

const initialVariants = [
  { size: 'Free Size', color: 'Default', stock: 0, sku: '' }
]

const availableSizes = [
  'Free Size',
  'S',
  'M',
  'L',
  'XL',
  'XXL'
]

function createSlug(value) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

function AddProduct() {
  const navigate = useNavigate()

  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(false)
  const [draftReady, setDraftReady] = useState(false)
  const [draftRestored, setDraftRestored] = useState(false)

  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [price, setPrice] = useState('')
  const [compareAtPrice, setCompareAtPrice] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [fabric, setFabric] = useState('')
  const [status, setStatus] = useState('draft')
  const [featured, setFeatured] = useState(false)

  const [frontImage, setFrontImage] = useState(null)
  const [backImage, setBackImage] = useState(null)

  const [variants, setVariants] = useState(initialVariants)

  // Restore saved draft.
  useEffect(() => {
    let active = true

    async function restoreDraft() {
      try {
        const draft = await loadAdminDraft(DRAFT_ID)

        if (!active) return

        if (draft) {
          setName(draft.name || '')
          setDescription(draft.description || '')
          setPrice(draft.price || '')
          setCompareAtPrice(draft.compareAtPrice || '')
          setCategoryId(draft.categoryId || '')
          setFabric(draft.fabric || '')
          setStatus(draft.status || 'draft')
          setFeatured(Boolean(draft.featured))
          setFrontImage(draft.frontImage || null)
          setBackImage(draft.backImage || null)

          setVariants(
            Array.isArray(draft.variants)
              ? draft.variants
              : initialVariants
          )

          setDraftRestored(true)
        }
      } catch (error) {
        console.error('Draft restoration error:', error)
      } finally {
        if (active) setDraftReady(true)
      }
    }

    restoreDraft()

    return () => {
      active = false
    }
  }, [])

  // Automatically save draft.
  useEffect(() => {
    if (!draftReady || loading) return

    const draft = {
      name,
      description,
      price,
      compareAtPrice,
      categoryId,
      fabric,
      status,
      featured,
      frontImage,
      backImage,
      variants
    }

    const timeout = setTimeout(() => {
      saveAdminDraft(DRAFT_ID, draft).catch(error => {
        console.error('Draft saving error:', error)
      })
    }, 500)

    return () => clearTimeout(timeout)
  }, [
    draftReady,
    loading,
    name,
    description,
    price,
    compareAtPrice,
    categoryId,
    fabric,
    status,
    featured,
    frontImage,
    backImage,
    variants
  ])

  // Load categories.
  useEffect(() => {
    let active = true

    async function fetchCategories() {
      const { data, error } = await supabase
        .from('categories')
        .select('id, name')
        .order('name', { ascending: true })

      if (error) {
        console.error('Category loading error:', error)
        return
      }

      if (active) {
        setCategories(data || [])
      }
    }

    fetchCategories()

    return () => {
      active = false
    }
  }, [])

  // Update variants.
  function updateVariant(index, field, value) {
    setVariants(current =>
      current.map((variant, i) =>
        i === index
          ? { ...variant, [field]: value }
          : variant
      )
    )
  }

  // Add another variant.
  function addVariant() {
    setVariants(current => [
      ...current,
      {
        size: 'S',
        color: 'Black',
        stock: 0,
        sku: ''
      }
    ])
  }

  // Remove variant.
  function removeVariant(index) {
    setVariants(current =>
      current.filter((_, i) => i !== index)
    )
  }

  // Upload image to Supabase Storage.
  async function uploadImage(file, viewType, productId) {
    const extension = file.name.split('.').pop()?.toLowerCase() || 'jpg'

    const filePath =
      `${productId}/${viewType}-${Date.now()}.${extension}`

    const { error } = await supabase.storage
      .from('product-images')
      .upload(filePath, file, {
        cacheControl: '31536000',
        upsert: false,
        contentType: file.type || 'image/jpeg'
      })

    if (error) throw error

    const { data } = supabase.storage
      .from('product-images')
      .getPublicUrl(filePath)

    return data.publicUrl
  }

  // Validate form.
  function validateProduct() {
    if (!name.trim()) {
      alert('Please enter a product name.')
      return false
    }

    if (!price || !Number.isFinite(Number(price)) || Number(price) <= 0) {
      alert('Please enter a valid product price.')
      return false
    }

    if (!frontImage || !backImage) {
      alert('Please upload both front and back images.')
      return false
    }

    if (
      compareAtPrice &&
      (!Number.isFinite(Number(compareAtPrice)) ||
        Number(compareAtPrice) < 0)
    ) {
      alert('Please enter a valid compare-at price.')
      return false
    }

    if (variants.length === 0) {
      alert('Please add at least one size or Free Size variant.')
      return false
    }

    const invalidVariant = variants.some(variant => {
      const stock = Number(variant.stock)

      return (
        !variant.size?.trim() ||
        !variant.color?.trim() ||
        variant.stock === '' ||
        !Number.isInteger(stock) ||
        stock < 0
      )
    })

    if (invalidVariant) {
      alert('Please check all size, color and stock values.')
      return false
    }

    return true
  }

  // Create product.
  async function handleSubmit(e) {
    e.preventDefault()

    if (loading || !validateProduct()) return

    setLoading(true)

    let productId = null

    try {
      const slug = createSlug(name)

      if (!slug) {
        throw new Error('Please enter a valid product name.')
      }

      // Step 1: Create product.
      const { data: product, error: productError } = await supabase
        .from('products')
        .insert({
          name: name.trim(),
          slug: `${slug}-${Date.now()}`,
          description: description.trim(),
          price: Number(price),
          compare_at_price: compareAtPrice
            ? Number(compareAtPrice)
            : null,
          category_id: categoryId || null,
          fabric: fabric.trim(),
          status,
          is_featured: featured
        })
        .select()
        .single()

      if (productError) throw productError

      productId = product.id

      // Step 2: Upload both images simultaneously.
      const [frontUrl, backUrl] = await Promise.all([
        uploadImage(frontImage, 'front', productId),
        uploadImage(backImage, 'back', productId)
      ])

      // Step 3: Insert images and variants simultaneously.
      const imageInsert = supabase
        .from('product_images')
        .insert([
          {
            product_id: productId,
            image_url: frontUrl,
            view_type: 'front',
            sort_order: 0
          },
          {
            product_id: productId,
            image_url: backUrl,
            view_type: 'back',
            sort_order: 1
          }
        ])

      const sizeInsert = supabase
        .from('product_sizes')
        .insert(
          variants.map(variant => ({
            product_id: productId,
            size: variant.size.trim(),
            color: variant.color.trim(),
            stock: Number(variant.stock),
            sku: variant.sku.trim() || null
          }))
        )

      const [imageResult, sizeResult] = await Promise.all([
        imageInsert,
        sizeInsert
      ])

      if (imageResult.error) throw imageResult.error
      if (sizeResult.error) throw sizeResult.error

      // Step 4: Clear draft.
      try {
        await clearAdminDraft(DRAFT_ID)
      } catch (error) {
        console.error('Draft clearing error:', error)
      }

      alert('Product created successfully!')

      // Step 5: Return to product listing.
      navigate('/admin/products')

    } catch (error) {
      console.error('Product creation error:', error)

      if (productId) {
        const { error: rollbackError } = await supabase
          .from('products')
          .delete()
          .eq('id', productId)

        if (rollbackError) {
          console.error('Product cleanup error:', rollbackError)

          alert(
            `Product creation failed: ${error.message}. Please check Supabase for incomplete records.`
          )
        } else {
          alert(`Product creation failed: ${error.message}`)
        }
      } else {
        alert(`Product creation failed: ${error.message}`)
      }

    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="add-product-page">

      <div className="add-product-header">
        <div>
          <h1>Add New Product</h1>
          <p>Add a new item to your VAYRA WEARS collection.</p>

          {draftRestored && (
            <p className="form-hint">
              Your previous unsaved draft has been restored.
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={() => navigate('/admin/products')}
          className="cancel-btn"
          disabled={loading}
        >
          Cancel
        </button>
      </div>

      <form onSubmit={handleSubmit}>

        <div className="add-product-grid">

          {/* BASIC INFORMATION */}
          <div className="add-product-main">

            <section className="product-form-card">
              <h2>Basic Information</h2>

              <label>Product Name *</label>
              <input
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="e.g. Pink Fur Khaadi Shawl"
                required
              />

              <label>Description</label>
              <textarea
                value={description}
                onChange={e => setDescription(e.target.value)}
                placeholder="Describe your product..."
                rows="5"
              />

              <label>Fabric</label>
              <input
                value={fabric}
                onChange={e => setFabric(e.target.value)}
                placeholder="e.g. Khaadi"
              />
            </section>

            {/* PRODUCT IMAGES */}
            <section className="product-form-card">
              <h2>Product Images</h2>

              <p className="form-hint">
                Upload front and back views of your product.
              </p>

              <div className="image-upload-grid">

                <div>
                  <label>Front Image *</label>

                  <input
                    type="file"
                    accept="image/*"
                    onChange={e =>
                      setFrontImage(e.target.files?.[0] || null)
                    }
                    required
                  />

                  {frontImage && (
                    <img
                      className="image-preview"
                      src={URL.createObjectURL(frontImage)}
                      alt="Front preview"
                    />
                  )}
                </div>

                <div>
                  <label>Back Image *</label>

                  <input
                    type="file"
                    accept="image/*"
                    onChange={e =>
                      setBackImage(e.target.files?.[0] || null)
                    }
                    required
                  />

                  {backImage && (
                    <img
                      className="image-preview"
                      src={URL.createObjectURL(backImage)}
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
                    Choose Free Size for shawls or clothing sizes for jackets,
                    hoodies and coats.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={addVariant}
                  className="add-variant-btn"
                  disabled={loading}
                >
                  + Add Variant
                </button>
              </div>

              {variants.map((variant, index) => (
                <div className="variant-row" key={index}>

                  <select
                    value={variant.size}
                    onChange={e =>
                      updateVariant(index, 'size', e.target.value)
                    }
                    disabled={loading}
                  >
                    {availableSizes.map(size => (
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
                    disabled={loading}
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
                    disabled={loading}
                  />

                  <input
                    value={variant.sku}
                    onChange={e =>
                      updateVariant(index, 'sku', e.target.value)
                    }
                    placeholder="SKU (optional)"
                    disabled={loading}
                  />

                  <button
                    type="button"
                    onClick={() => removeVariant(index)}
                    className="remove-variant-btn"
                    disabled={loading}
                    title="Remove variant"
                  >
                    ×
                  </button>

                </div>
              ))}

              {variants.length === 0 && (
                <p className="form-hint">
                  No variants added. Add at least one variant to continue.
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
                placeholder="5000"
                required
              />

              <label>Compare at Price (Rs.)</label>

              <input
                type="number"
                min="0"
                step="0.01"
                value={compareAtPrice}
                onChange={e => setCompareAtPrice(e.target.value)}
                placeholder="6000"
              />
            </section>

            {/* CATEGORY */}
            <section className="product-form-card">
              <h2>Category</h2>

              <label>Select Category</label>

              <select
                value={categoryId}
                onChange={e => setCategoryId(e.target.value)}
              >
                <option value="">Select category</option>

                {categories.map(category => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </section>

            {/* SAVE */}
            <button
              type="submit"
              className="save-product-btn"
              disabled={loading || !draftReady}
            >
              {loading
                ? 'Uploading Product...'
                : !draftReady
                ? 'Restoring Draft...'
                : 'Save Product'}
            </button>

            {loading && (
              <p className="form-hint">
                Uploading images and saving product information. Please
                don't close this page.
              </p>
            )}

          </div>

        </div>

      </form>

    </div>
  )
}

export default AddProduct
