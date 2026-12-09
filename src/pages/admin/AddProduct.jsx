
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { clearAdminDraft } from '../../lib/adminDraft'
import './AddProduct.css'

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
  const [categoriesLoading, setCategoriesLoading] = useState(true)

  // Fresh product form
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

  const [variants, setVariants] = useState([
    { ...initialVariants[0] }
  ])

  // CLEAR OLD SAVED DRAFT
  useEffect(() => {
    async function clearOldDraft() {
      try {
        await clearAdminDraft('add-product-draft')
      } catch (error) {
        console.error('Old draft cleanup error:', error)
      }
    }

    clearOldDraft()
  }, [])

  // LOAD CATEGORIES
  useEffect(() => {
    let active = true

    async function fetchCategories() {
      try {
        const { data, error } = await supabase
          .from('categories')
          .select('id, name')
          .order('name', { ascending: true })

        if (error) throw error

        if (active) {
          setCategories(data || [])
        }
      } catch (error) {
        console.error('Category loading error:', error)
        alert(`Could not load categories: ${error.message}`)
      } finally {
        if (active) {
          setCategoriesLoading(false)
        }
      }
    }

    fetchCategories()

    return () => {
      active = false
    }
  }, [])

  // UPDATE VARIANT
  function updateVariant(index, field, value) {
    setVariants(current =>
      current.map((variant, i) =>
        i === index
          ? { ...variant, [field]: value }
          : variant
      )
    )
  }

  // ADD VARIANT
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

  // REMOVE VARIANT
  function removeVariant(index) {
    setVariants(current =>
      current.filter((_, i) => i !== index)
    )
  }

  // UPLOAD IMAGE TO SUPABASE STORAGE
  async function uploadImage(file, viewType, productId) {
    const extension =
      file.name.split('.').pop()?.toLowerCase() || 'jpg'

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

  // VALIDATE PRODUCT
  function validateProduct() {
    if (!name.trim()) {
      alert('Please enter a product name.')
      return false
    }

    if (
      !price ||
      !Number.isFinite(Number(price)) ||
      Number(price) <= 0
    ) {
      alert('Please enter a valid product price.')
      return false
    }

    if (!frontImage || !backImage) {
      alert('Please upload both front and back images.')
      return false
    }

    if (
      compareAtPrice &&
      (
        !Number.isFinite(Number(compareAtPrice)) ||
        Number(compareAtPrice) < 0
      )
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

  // CREATE PRODUCT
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

      // STEP 1: CREATE PRODUCT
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

      // STEP 2: UPLOAD FRONT AND BACK IMAGES
      const [frontUrl, backUrl] = await Promise.all([
        uploadImage(frontImage, 'front', productId),
        uploadImage(backImage, 'back', productId)
      ])

      // STEP 3: SAVE PRODUCT IMAGES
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

      // STEP 4: SAVE SIZES AND STOCK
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

      // STEP 5: CLEAR OLD DRAFT
      try {
        await clearAdminDraft('add-product-draft')
      } catch (error) {
        console.error('Draft clearing error:', error)
      }

      alert('Product created successfully!')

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

      {/* HEADER */}
      <div className="add-product-header">
        <div>
          <h1>Add New Product</h1>
          <p>Add a new item to your VAYRA WEARS collection.</p>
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
                disabled={loading}
              />

              <label>Description</label>
              <textarea
                value={description}
                onChange={e => setDescription(e.target.value)}
                placeholder="Describe your product..."
                rows="5"
                disabled={loading}
              />

              <label>Fabric</label>
              <input
                value={fabric}
                onChange={e => setFabric(e.target.value)}
                placeholder="e.g. Khaadi"
                disabled={loading}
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
                    disabled={loading}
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
                    disabled={loading}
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
                    Choose Free Size for shawls or clothing sizes
                    for jackets, hoodies and coats.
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
                disabled={loading}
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
                  disabled={loading}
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
                disabled={loading}
              />

              <label>Compare at Price (Rs.)</label>

              <input
                type="number"
                min="0"
                step="0.01"
                value={compareAtPrice}
                onChange={e => setCompareAtPrice(e.target.value)}
                placeholder="6000"
                disabled={loading}
              />
            </section>

            {/* CATEGORY */}
            <section className="product-form-card">
              <h2>Category</h2>

              <label>Select Category</label>

              <select
                value={categoryId}
                onChange={e => setCategoryId(e.target.value)}
                disabled={loading || categoriesLoading}
              >
                <option value="">
                  {categoriesLoading
                    ? 'Loading categories...'
                    : 'Select category'}
                </option>

                {categories.map(category => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>

              {!categoriesLoading && categories.length === 0 && (
                <p className="form-hint">
                  No categories found. Please add a category first.
                </p>
              )}
            </section>

            {/* SAVE */}
            <button
              type="submit"
              className="save-product-btn"
              disabled={loading}
            >
              {loading ? 'Uploading Product...' : 'Save Product'}
            </button>

            {loading && (
              <p className="form-hint">
                Uploading images and saving product information.
                Please don't close this page.
              </p>
            )}

          </div>

        </div>

      </form>

    </div>
  )
}

export default AddProduct

