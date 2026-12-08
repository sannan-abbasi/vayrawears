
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
  { size: 'S', color: 'Black', stock: 0, sku: '' },
  { size: 'M', color: 'Black', stock: 0, sku: '' },
  { size: 'L', color: 'Black', stock: 0, sku: '' },
  { size: 'XL', color: 'Black', stock: 0, sku: '' }
]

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

  // Load saved draft when the page opens.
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
            Array.isArray(draft.variants) && draft.variants.length
              ? draft.variants
              : initialVariants
          )

          setDraftRestored(true)
        }
      } catch (error) {
        console.error('Could not restore product draft:', error)
      } finally {
        if (active) setDraftReady(true)
      }
    }

    restoreDraft()

    return () => {
      active = false
    }
  }, [])

  // Automatically save form data and selected images.
  useEffect(() => {
    if (!draftReady) return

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
        console.error('Could not save product draft:', error)
      })
    }, 200)

    return () => clearTimeout(timeout)
  }, [
    draftReady,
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

  // Load categories from Supabase.
  useEffect(() => {
    async function fetchCategories() {
      const { data, error } = await supabase
        .from('categories')
        .select('id, name')
        .order('name')

      if (error) {
        console.error('Categories error:', error)
      } else {
        setCategories(data || [])
      }
    }

    fetchCategories()
  }, [])

  function createSlug(value) {
    return value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
  }

  function updateVariant(index, field, value) {
    setVariants(current =>
      current.map((variant, i) =>
        i === index
          ? { ...variant, [field]: value }
          : variant
      )
    )
  }

  function addVariant() {
    setVariants(current => [
      ...current,
      { size: 'S', color: 'Black', stock: 0, sku: '' }
    ])
  }

  function removeVariant(index) {
    setVariants(current =>
      current.filter((_, i) => i !== index)
    )
  }

  async function uploadImage(file, viewType, productId) {
    const extension = file.name.split('.').pop()
    const filePath = `${productId}/${viewType}-${Date.now()}.${extension}`

    const { error } = await supabase.storage
      .from('product-images')
      .upload(filePath, file)

    if (error) throw error

    const { data } = supabase.storage
      .from('product-images')
      .getPublicUrl(filePath)

    return data.publicUrl
  }

  async function handleSubmit(e) {
    e.preventDefault()

    if (!name.trim() || !price || !frontImage || !backImage) {
      alert('Please enter the product name, price and both images.')
      return
    }

    if (variants.length === 0) {
      alert('Please add at least one size variant.')
      return
    }

    const invalidVariant = variants.some(
      variant =>
        !variant.size.trim() ||
        !variant.color.trim() ||
        variant.stock === '' ||
        Number(variant.stock) < 0 ||
        !Number.isInteger(Number(variant.stock))
    )

    if (invalidVariant) {
      alert('Please check all size, color and stock values.')
      return
    }

    if (Number(price) < 0) {
      alert('Price cannot be negative.')
      return
    }

    setLoading(true)

    let productId = null

    try {
      const slug = createSlug(name)

      if (!slug) {
        throw new Error('Please enter a valid product name.')
      }

      const { data: product, error: productError } = await supabase
        .from('products')
        .insert({
          name: name.trim(),
          slug: `${slug}-${Date.now()}`,
          description,
          price: Number(price),
          compare_at_price: compareAtPrice
            ? Number(compareAtPrice)
            : null,
          category_id: categoryId || null,
          fabric,
          status,
          is_featured: featured
        })
        .select()
        .single()

      if (productError) throw productError

      productId = product.id

      const frontUrl = await uploadImage(
        frontImage,
        'front',
        productId
      )

      const backUrl = await uploadImage(
        backImage,
        'back',
        productId
      )

      const { error: imageError } = await supabase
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

      if (imageError) throw imageError

      const { error: sizeError } = await supabase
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

      if (sizeError) throw sizeError

      // Clear the saved draft after successful creation.
      try {
        await clearAdminDraft(DRAFT_ID)
      } catch (draftError) {
        console.error('Could not clear product draft:', draftError)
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
          console.error('Cleanup error:', rollbackError)
          alert(
            `Product creation failed: ${error.message}. Please check Supabase for partially uploaded images.`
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
        >
          Cancel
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
                onChange={e => setName(e.target.value)}
                placeholder="Enter product name"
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
                placeholder="e.g. Lawn, Cotton, Silk"
              />
            </section>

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

            <section className="product-form-card">
              <div className="variants-heading">
                <div>
                  <h2>Sizes & Inventory</h2>
                  <p className="form-hint">
                    Manage sizes, colors and stock quantities.
                  </p>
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
                    onChange={e =>
                      updateVariant(index, 'size', e.target.value)
                    }
                  >
                    {['S', 'M', 'L', 'XL', 'XXL'].map(size => (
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
                  />

                  <input
                    value={variant.sku}
                    onChange={e =>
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

            <section className="product-form-card">
              <h2>Category</h2>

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

            <button
              type="submit"
              className="save-product-btn"
              disabled={loading || !draftReady}
            >
              {loading
                ? 'Saving Product...'
                : !draftReady
                ? 'Restoring Draft...'
                : 'Save Product'}
            </button>

          </div>

        </div>

      </form>

    </div>
  )
}

export default AddProduct
