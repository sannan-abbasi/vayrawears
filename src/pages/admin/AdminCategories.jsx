
import { useEffect, useState } from 'react';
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

  const [editingId, setEditingId] = useState(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugEdited, setSlugEdited] = useState(false);
  const [imageFile, setImageFile] = useState(null);
  const [existingImageUrl, setExistingImageUrl] = useState('');

  async function fetchCategories() {
    setLoading(true);

    try {
      const { data, error } = await supabase
        .from('categories')
        .select('*')
        .order('name', { ascending: true });

      if (error) throw error;

      setCategories(data || []);
    } catch (err) {
      console.error('Error fetching categories:', err);
      alert(`Could not load categories: ${err.message}`);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchCategories();
  }, []);

  function resetForm() {
    setEditingId(null);
    setName('');
    setSlug('');
    setSlugEdited(false);
    setImageFile(null);
    setExistingImageUrl('');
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
    const extension = file.name.split('.').pop();
    const filePath = `categories/${createSlug(name)}-${Date.now()}.${extension}`;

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

    const cleanName = name.trim();
    const cleanSlug = createSlug(slug || cleanName);

    if (!cleanName || !cleanSlug) {
      alert('Please enter a valid category name.');
      return;
    }

    setSaving(true);

    try {
      // Check duplicate slug, excluding the category being edited.
      const { data: duplicate, error: checkError } = await supabase
        .from('categories')
        .select('id, name, slug')
        .eq('slug', cleanSlug)
        .maybeSingle();

      if (checkError) throw checkError;

      if (duplicate && duplicate.id !== editingId) {
        throw new Error(
          `The slug "${cleanSlug}" is already used by "${duplicate.name}". Please choose another slug.`
        );
      }

      // Check duplicate category name.
      const { data: duplicateName, error: nameCheckError } = await supabase
        .from('categories')
        .select('id, name')
        .ilike('name', cleanName)
        .maybeSingle();

      if (nameCheckError) throw nameCheckError;

      if (duplicateName && duplicateName.id !== editingId) {
        throw new Error(
          `The category "${cleanName}" already exists. Please edit the existing category instead.`
        );
      }

      let imageUrl = existingImageUrl;

      if (imageFile) {
        imageUrl = await uploadCategoryImage(imageFile);
      }

      const payload = {
        name: cleanName,
        slug: cleanSlug,
        ...(imageUrl ? { image_url: imageUrl } : {}),
      };

      if (editingId) {
        const { error } = await supabase
          .from('categories')
          .update(payload)
          .eq('id', editingId);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('categories')
          .insert(payload);

        if (error) throw error;
      }

      alert(editingId ? 'Category updated successfully!' : 'Category added successfully!');

      resetForm();
      await fetchCategories();

    } catch (err) {
      console.error('Save category error:', err);

      if (err.code === '23505') {
        alert('This category slug already exists. Please use a different slug.');
      } else {
        alert(`Failed to save category: ${err.message}`);
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(category) {
    const confirmed = window.confirm(
      `Delete category "${category.name}"? Products in this category will become uncategorized.`
    );

    if (!confirmed) return;

    try {
      const { error } = await supabase
        .from('categories')
        .delete()
        .eq('id', category.id);

      if (error) throw error;

      if (editingId === category.id) {
        resetForm();
      }

      await fetchCategories();

    } catch (err) {
      console.error('Delete category error:', err);
      alert(`Failed to delete category: ${err.message}`);
    }
  }

  return (
    <div className="add-product-page">
      <div className="add-product-header">
        <div>
          <h1>Categories</h1>
          <p>Organize your VAYRA WEARS collections and storefront filters.</p>
        </div>
      </div>

      <div className="add-product-grid">
        <div className="add-product-main">
          <section className="product-form-card">
            <h2>All Categories ({categories.length})</h2>

            {loading ? (
              <p className="form-hint">Loading categories...</p>
            ) : categories.length === 0 ? (
              <p className="form-hint">
                No categories yet. Add your first category using the form on the right.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {categories.map((cat) => (
                  <div
                    key={cat.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '14px',
                      padding: '12px 14px',
                      border: '1px solid #eee',
                      borderRadius: '6px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      {cat.image_url && (
                        <img
                          src={cat.image_url}
                          alt={cat.name}
                          style={{
                            width: '48px',
                            height: '48px',
                            objectFit: 'cover',
                            borderRadius: '5px',
                            background: '#f7f7f7',
                          }}
                        />
                      )}

                      <div>
                        <strong style={{ display: 'block', fontSize: '14px' }}>
                          {cat.name}
                        </strong>
                        <span className="form-hint">/{cat.slug}</span>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button
                        type="button"
                        className="cancel-btn"
                        onClick={() => startEdit(cat)}
                      >
                        Edit
                      </button>

                      <button
                        type="button"
                        className="remove-variant-btn"
                        style={{ padding: '0 12px', fontSize: '14px' }}
                        onClick={() => handleDelete(cat)}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        <div className="add-product-sidebar">
          <form className="product-form-card" onSubmit={handleSubmit}>
            <h2>{editingId ? 'Edit Category' : 'Add New Category'}</h2>

            <label>Category Name *</label>
            <input
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="e.g. Woolen Shawls"
              required
            />

            <label>Slug *</label>
            <input
              value={slug}
              onChange={(e) => {
                setSlug(e.target.value);
                setSlugEdited(true);
              }}
              placeholder="e.g. woolen-shawls"
              required
            />

            <label>Category Image (optional)</label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setImageFile(e.target.files?.[0] || null)}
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

            <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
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
