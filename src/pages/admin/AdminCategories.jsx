
import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import './AddProduct.css';

function createSlug(value) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export default function AdminCategories() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [editingId, setEditingId] = useState(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugEdited, setSlugEdited] = useState(false);
  const [imageFile, setImageFile] = useState(null);
  const [existingImageUrl, setExistingImageUrl] = useState('');

  const fetchCategories = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('categories')
        .select('*')
        .order('name', { ascending: true });

      if (error) throw error;

      setCategories(data || []);
    } catch (err) {
      console.error('Fetch categories error:', err);
      alert(`Could not load categories: ${err.message}`);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  function resetForm() {
    setEditingId(null);
    setName('');
    setSlug('');
    setSlugEdited(false);
    setImageFile(null);
    setExistingImageUrl('');

    const fileInput = document.getElementById('category-image');
    if (fileInput) fileInput.value = '';
  }

  function handleNameChange(value) {
    setName(value);

    if (!slugEdited) {
      setSlug(createSlug(value));
    }
  }

  function startEdit(category) {
    setEditingId(category.id);
    setName(category.name || '');
    setSlug(category.slug || createSlug(category.name || ''));
    setSlugEdited(true);
    setImageFile(null);
    setExistingImageUrl(category.image_url || '');
  }

  async function uploadCategoryImage(file) {
    const extension = file.name.split('.').pop()?.toLowerCase() || 'jpg';
    const filePath = `categories/${createSlug(name)}-${Date.now()}.${extension}`;

    const { error } = await supabase.storage
      .from('product-images')
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: false,
      });

    if (error) throw error;

    const { data } = supabase.storage
      .from('product-images')
      .getPublicUrl(filePath);

    return data.publicUrl;
  }

  async function handleSubmit(e) {
    e.preventDefault();

    if (saving) return;

    const cleanName = name.trim();
    const cleanSlug = createSlug(slug || cleanName);

    if (!cleanName || !cleanSlug) {
      alert('Please enter a valid category name.');
      return;
    }

    setSaving(true);

    try {
      let imageUrl = existingImageUrl;

      // Upload image only if a new one is selected.
      if (imageFile) {
        imageUrl = await uploadCategoryImage(imageFile);
      }

      const payload = {
        name: cleanName,
        slug: cleanSlug,
        image_url: imageUrl || null,
      };

      if (editingId) {
        const { data, error } = await supabase
          .from('categories')
          .update(payload)
          .eq('id', editingId)
          .select()
          .single();

        if (error) throw error;

        // Update existing category immediately.
        setCategories(current =>
          current
            .map(category =>
              category.id === editingId ? data : category
            )
            .sort((a, b) => a.name.localeCompare(b.name))
        );

        alert('Category updated successfully!');

      } else {
        const { data, error } = await supabase
          .from('categories')
          .insert(payload)
          .select()
          .single();

        if (error) throw error;

        // Add new category immediately without refetching.
        setCategories(current =>
          [...current, data].sort((a, b) =>
            a.name.localeCompare(b.name)
          )
        );

        alert('Category added successfully!');
      }

      resetForm();

    } catch (err) {
      console.error('Save category error:', err);

      alert(`Failed to save category: ${err.message}`);

    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(category) {
    if (deletingId) return;

    const confirmed = window.confirm(
      `Delete category "${category.name}"?`
    );

    if (!confirmed) return;

    setDeletingId(category.id);

    try {
      const { error } = await supabase
        .from('categories')
        .delete()
        .eq('id', category.id);

      if (error) throw error;

      setCategories(current =>
        current.filter(item => item.id !== category.id)
      );

      if (editingId === category.id) {
        resetForm();
      }

    } catch (err) {
      console.error('Delete category error:', err);
      alert(`Failed to delete category: ${err.message}`);

    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="add-product-page">

      <div className="add-product-header">
        <div>
          <h1>Categories</h1>
          <p>
            Organize your VAYRA WEARS collections and storefront filters.
          </p>
        </div>

        <button
          type="button"
          className="cancel-btn"
          onClick={fetchCategories}
          disabled={loading}
        >
          ↻ Refresh
        </button>
      </div>

      <div className="add-product-grid">

        {/* EXISTING CATEGORIES */}
        <div className="add-product-main">
          <section className="product-form-card">
            <h2>All Categories ({categories.length})</h2>

            {loading ? (
              <p className="form-hint">Loading categories...</p>
            ) : categories.length === 0 ? (
              <p className="form-hint">
                No categories yet. Add your first category.
              </p>
            ) : (
              <div style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
              }}>
                {categories.map(category => (
                  <div
                    key={category.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: '14px',
                      padding: '12px 14px',
                      border: '1px solid #eee',
                      borderRadius: '6px',
                    }}
                  >
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                    }}>
                      {category.image_url && (
                        <img
                          src={category.image_url}
                          alt={category.name}
                          loading="lazy"
                          style={{
                            width: '55px',
                            height: '55px',
                            objectFit: 'cover',
                            borderRadius: '5px',
                          }}
                        />
                      )}

                      <div>
                        <strong style={{
                          display: 'block',
                          fontSize: '14px',
                        }}>
                          {category.name}
                        </strong>

                        <span className="form-hint">
                          /{category.slug}
                        </span>
                      </div>
                    </div>

                    <div style={{
                      display: 'flex',
                      gap: '8px',
                    }}>
                      <button
                        type="button"
                        className="cancel-btn"
                        onClick={() => startEdit(category)}
                      >
                        Edit
                      </button>

                      <button
                        type="button"
                        className="remove-variant-btn"
                        disabled={Boolean(deletingId)}
                        onClick={() => handleDelete(category)}
                      >
                        {deletingId === category.id
                          ? 'Deleting...'
                          : 'Delete'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* ADD / EDIT FORM */}
        <div className="add-product-sidebar">
          <form
            className="product-form-card"
            onSubmit={handleSubmit}
          >
            <h2>
              {editingId ? 'Edit Category' : 'Add New Category'}
            </h2>

            <label>Category Name *</label>

            <input
              value={name}
              onChange={e => handleNameChange(e.target.value)}
              placeholder="e.g. Woolen Shawls"
              required
            />

            <label>Slug *</label>

            <input
              value={slug}
              onChange={e => {
                setSlug(e.target.value);
                setSlugEdited(true);
              }}
              placeholder="e.g. woolen-shawls"
              required
            />

            <label>Category Image (optional)</label>

            <input
              id="category-image"
              type="file"
              accept="image/*"
              onChange={e =>
                setImageFile(e.target.files?.[0] || null)
              }
            />

            {(imageFile || existingImageUrl) && (
              <img
                className="image-preview"
                src={
                  imageFile
                    ? URL.createObjectURL(imageFile)
                    : existingImageUrl
                }
                alt="Category preview"
              />
            )}

            <div style={{
              display: 'flex',
              gap: '10px',
              marginTop: '20px',
            }}>
              <button
                type="submit"
                className="save-product-btn"
                disabled={saving}
              >
                {saving
                  ? 'Saving...'
                  : editingId
                  ? 'Update Category'
                  : 'Add Category'}
              </button>

              {editingId && (
                <button
                  type="button"
                  className="cancel-btn"
                  onClick={resetForm}
                  disabled={saving}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>

      </div>
    </div>
  );
}
