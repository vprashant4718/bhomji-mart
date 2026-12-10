import React, { useState, useEffect, useRef } from 'react';
import {
  apiGetAdminCategories,
  apiCreateCategory,
  apiUpdateCategory,
  apiDeleteCategory,
  apiUploadImage,
} from '../lib/api';
import { Pagination } from '../components/common/Pagination';

export const Categories: React.FC = () => {
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<any | null>(null);
  const [categoryToDelete, setCategoryToDelete] = useState<any | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Pagination & Search States
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [search, setSearch] = useState('');

  // Form states
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [image, setImage] = useState('');
  const [description, setDescription] = useState('');
  const [displayOrder, setDisplayOrder] = useState('1');
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setUploadingImage(true);
      const folderPath = `categories/${slug.trim() || 'general'}`;
      const res = await apiUploadImage(file, folderPath);
      if (res.success && res.url) {
        setImage(res.url);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to upload image. Please try again.');
    } finally {
      setUploadingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const fetchCategories = async (targetPage = page, targetLimit = limit, targetSearch = search) => {
    try {
      setLoading(true);
      const res = await apiGetAdminCategories({
        page: targetPage,
        limit: targetLimit,
        search: targetSearch || undefined,
      });
      if (res.success && res.categories) {
        setCategories(res.categories);
        if (res.pagination) {
          setTotalPages(res.pagination.pages);
          setTotalCount(res.pagination.total);
          setPage(res.pagination.page);
        } else {
          setTotalPages(1);
          setTotalCount(res.categories.length);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories(page, limit, search);
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchCategories(1, limit, search);
  };

  const handlePageChange = (newPage: number) => {
    setPage(newPage);
    fetchCategories(newPage, limit, search);
  };

  const handleLimitChange = (newLimit: number) => {
    setLimit(newLimit);
    setPage(1);
    fetchCategories(1, newLimit, search);
  };

  const openAddModal = () => {
    setEditingCategory(null);
    setName('');
    setSlug('');
    setImage('');
    setDescription('');
    setDisplayOrder(String(categories.length + 1));
    setIsActive(true);
    setError(null);
    setModalOpen(true);
  };

  const openEditModal = (cat: any) => {
    setEditingCategory(cat);
    setName(cat.name);
    setSlug(cat.slug);
    setImage(cat.image || '');
    setDescription(cat.description || '');
    setDisplayOrder(String(cat.displayOrder || 1));
    setIsActive(cat.isActive ?? true);
    setError(null);
    setModalOpen(true);
  };

  const handleNameChange = (val: string) => {
    setName(val);
    if (!editingCategory) {
      setSlug(
        val
          .toLowerCase()
          .replace(/[^\w ]+/g, '')
          .replace(/ +/g, '-')
      );
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);

    try {
      const payload = {
        name,
        slug: slug.trim() || undefined,
        image: image.trim() || undefined,
        description: description.trim() || undefined,
        displayOrder: Number(displayOrder) || 1,
        isActive,
      };

      if (editingCategory) {
        await apiUpdateCategory(editingCategory._id, payload);
      } else {
        await apiCreateCategory(payload);
      }

      setModalOpen(false);
      fetchCategories();
    } catch (err: any) {
      setError(err.message || 'Failed to save category');
    } finally {
      setSaving(false);
    }
  };

  const confirmDeleteCategory = async () => {
    if (!categoryToDelete) return;
    try {
      setIsDeleting(true);
      await apiDeleteCategory(categoryToDelete._id);
      setCategoryToDelete(null);
      fetchCategories(page, limit, search);
    } catch (err: any) {
      alert(err.message || 'Failed to delete category');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="flex flex-col w-full gap-space-lg">
      {/* Page Header & Action Bar */}
      <header className="p-3.5 sm:p-4 bg-surface-container-lowest rounded-xl shadow-2xs border border-outline-variant/20 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div>
          <div className="flex items-center gap-space-xs text-on-surface-variant text-[10px] mb-0.5 uppercase tracking-wider font-semibold">
            <span>Catalog Architecture</span>
            <span className="material-symbols-outlined text-[12px]">chevron_right</span>
            <span className="text-primary font-semibold">Taxonomy Matrix</span>
          </div>
          <div className="flex items-center gap-2">
            <h1 className="text-lg sm:text-xl font-bold text-primary tracking-tight">Categories</h1>
            <span className="px-2 py-0.5 rounded-full bg-secondary-container text-on-secondary-container text-[10px] font-semibold">
              Live Storefront Map
            </span>
          </div>
          <p className="text-xs text-on-surface-variant mt-0.5">
            Organize taxonomy, product collections, and storefront aisle navigation for Bhomji Mart
          </p>
        </div>

        {/* Action CTAs */}
        <div className="flex flex-wrap items-center gap-2">
          <form onSubmit={handleSearchSubmit} className="relative min-w-[220px]">
            <input
              type="text"
              placeholder="Search category or slug..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full py-1.5 pl-8 pr-3 text-xs bg-surface-container-low border border-outline-variant/30 rounded-lg text-on-surface focus:outline-none focus:ring-1 focus:ring-primary"
            />
            <span className="material-symbols-outlined text-[16px] text-on-surface-variant absolute left-2.5 top-1/2 -translate-y-1/2">
              search
            </span>
          </form>

          <button
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-on-primary hover:bg-primary-container transition-all shadow-xs text-xs font-semibold cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">add_circle</span>
            <span>+ Add Category</span>
          </button>
        </div>
      </header>

      {/* KPI Metric Strip */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        <div className="p-3 sm:p-3.5 rounded-xl bg-surface-container-lowest shadow-2xs border border-outline-variant/20 flex items-center justify-between">
          <div>
            <span className="text-[10px] text-on-surface-variant block uppercase tracking-wider font-semibold">
              Total Categories
            </span>
            {loading ? (
              <div className="h-5 w-12 bg-surface-container rounded-md animate-pulse my-1" />
            ) : (
              <div className="flex items-baseline gap-1 mt-0.5">
                <span className="text-base sm:text-lg text-primary font-bold">
                  {categories.length}
                </span>
                <span className="text-[10px] text-secondary font-semibold">Aisles</span>
              </div>
            )}
          </div>
          <div className="w-8 h-8 rounded-lg bg-surface-container flex items-center justify-center text-primary">
            <span className="material-symbols-outlined text-[18px]">category</span>
          </div>
        </div>

        <div className="p-3 sm:p-3.5 rounded-xl bg-surface-container-lowest shadow-2xs border border-outline-variant/20 flex items-center justify-between">
          <div>
            <span className="text-[10px] text-on-surface-variant block uppercase tracking-wider font-semibold">
              Active on Storefront
            </span>
            {loading ? (
              <div className="h-5 w-12 bg-surface-container rounded-md animate-pulse my-1" />
            ) : (
              <div className="flex items-baseline gap-1 mt-0.5">
                <span className="text-base sm:text-lg text-secondary font-bold">
                  {categories.filter((c) => c.isActive).length}
                </span>
                <span className="text-[10px] text-secondary font-semibold">Published</span>
              </div>
            )}
          </div>
          <div className="w-8 h-8 rounded-lg bg-secondary-container/40 flex items-center justify-center text-secondary">
            <span className="material-symbols-outlined text-[18px]">visibility</span>
          </div>
        </div>

        <div className="p-3 sm:p-3.5 rounded-xl bg-surface-container-lowest shadow-2xs border border-outline-variant/20 flex items-center justify-between col-span-2 md:col-span-1">
          <div>
            <span className="text-[10px] text-on-surface-variant block uppercase tracking-wider font-semibold">
              Taxonomy Hierarchy
            </span>
            <div className="flex items-baseline gap-1 mt-0.5">
              <span className="text-base sm:text-lg text-on-surface font-bold">100%</span>
              <span className="text-[10px] text-on-surface-variant">Synchronized</span>
            </div>
          </div>
          <div className="w-8 h-8 rounded-lg bg-surface-container flex items-center justify-center text-on-surface-variant">
            <span className="material-symbols-outlined text-[18px]">account_tree</span>
          </div>
        </div>
      </div>

      {/* Categories Table */}
      <div className="bg-surface-container-lowest rounded-xl shadow-2xs border border-outline-variant/20 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="bg-surface-container-low border-b border-outline-variant/20 text-on-surface-variant text-[11px] font-bold uppercase tracking-wider">
                <th className="py-2 px-3">Order</th>
                <th className="py-2 px-3">Category / Aisle</th>
                <th className="py-2 px-3">Slug URL</th>
                <th className="py-2 px-3">Status</th>
                <th className="py-2 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/10">
              {loading ? (
                [...Array(5)].map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="py-2 px-3">
                      <div className="h-3.5 bg-surface-container rounded w-6"></div>
                    </td>
                    <td className="py-2 px-3">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-lg bg-surface-container shrink-0"></div>
                        <div>
                          <div className="h-3.5 bg-surface-container rounded w-28"></div>
                          <div className="h-2.5 bg-surface-container rounded w-16 mt-1"></div>
                        </div>
                      </div>
                    </td>
                    <td className="py-2 px-3">
                      <div className="h-3.5 bg-surface-container rounded w-24"></div>
                    </td>
                    <td className="py-2 px-3">
                      <div className="h-4 bg-surface-container rounded-full w-14"></div>
                    </td>
                    <td className="py-2 px-3 text-right">
                      <div className="h-6 bg-surface-container rounded-lg w-14 ml-auto"></div>
                    </td>
                  </tr>
                ))
              ) : categories.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-on-surface-variant text-xs">
                    No categories found. Click "+ Add Category" to create the first aisle.
                  </td>
                </tr>
              ) : (
                categories
                  .sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0))
                  .map((cat) => (
                    <tr key={cat._id} className="hover:bg-surface-container-low/40 transition-colors">
                      <td className="py-2 px-3 font-bold text-on-surface-variant text-xs">
                        #{cat.displayOrder || 1}
                      </td>

                      <td className="py-2 px-3">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-lg bg-surface-container flex items-center justify-center overflow-hidden shrink-0 border border-outline-variant/30">
                            {cat.image ? (
                              <img src={cat.image} alt={cat.name} className="w-full h-full object-cover" />
                            ) : (
                              <span className="material-symbols-outlined text-outline text-[16px]">
                                category
                              </span>
                            )}
                          </div>
                          <div>
                            <span className="text-xs text-on-surface font-semibold block">
                              {cat.name}
                            </span>
                            {cat.description && (
                              <p className="text-[10px] text-on-surface-variant truncate max-w-xs">
                                {cat.description}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="py-2 px-3 font-mono text-[11px] text-on-surface-variant">
                        /category/{cat.slug}
                      </td>

                      <td className="py-2 px-3">
                        {cat.isActive ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-secondary-container text-on-secondary-container text-[10px] font-semibold">
                            <span className="w-1.5 h-1.5 rounded-full bg-secondary"></span>
                            Live
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-surface-container text-on-surface-variant text-[10px]">
                            Hidden
                          </span>
                        )}
                      </td>

                      <td className="py-2 px-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => openEditModal(cat)}
                            className="p-1 rounded-lg text-primary hover:bg-primary-fixed transition-colors cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-[16px]">edit</span>
                          </button>
                          <button
                            onClick={() => setCategoryToDelete(cat)}
                            title="Delete category"
                            className="p-1 rounded-lg text-error hover:bg-error-container/40 transition-colors cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-[16px]">delete</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          currentPage={page}
          totalPages={totalPages}
          totalItems={totalCount}
          itemsPerPage={limit}
          onPageChange={handlePageChange}
          onItemsPerPageChange={handleLimitChange}
          pageSizeOptions={[5, 10, 20, 50]}
        />
      </div>

      {/* Add / Edit Category Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg bg-surface-container-lowest rounded-2xl shadow-2xl overflow-hidden border border-outline-variant/30 animate-in fade-in zoom-in-95">
            <div className="p-space-lg bg-surface-container-low border-b border-outline-variant/20 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-[22px]">category</span>
                <h3 className="font-headline-sm text-title-md text-on-surface font-bold">
                  {editingCategory ? 'Edit Category' : 'Create New Category'}
                </h3>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1 rounded-lg hover:bg-surface-container text-on-surface-variant cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-space-lg flex flex-col gap-space-md">
              {error && (
                <div className="p-space-sm rounded-lg bg-error-container text-on-error-container font-body-sm text-body-sm flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px] text-error">error</span>
                  <span>{error}</span>
                </div>
              )}

              <div className="flex flex-col gap-1.5">
                <label className="font-label-md text-label-md text-on-surface">Category Name *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="e.g., Dairy & Breakfast"
                  className="w-full bg-surface-container-low px-4 py-2.5 rounded-lg text-body-md text-on-surface outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div className="grid grid-cols-2 gap-space-md">
                <div className="flex flex-col gap-1.5">
                  <label className="font-label-md text-label-md text-on-surface">URL Slug</label>
                  <input
                    type="text"
                    required
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    placeholder="dairy-breakfast"
                    className="w-full bg-surface-container-low px-4 py-2.5 rounded-lg text-body-md text-on-surface font-mono text-sm outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="font-label-md text-label-md text-on-surface">Display Sort Order</label>
                  <input
                    type="number"
                    min="1"
                    value={displayOrder}
                    onChange={(e) => setDisplayOrder(e.target.value)}
                    className="w-full bg-surface-container-low px-4 py-2.5 rounded-lg text-body-md text-on-surface outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <label className="font-label-md text-label-md text-on-surface">Category Image</label>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploadingImage}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-secondary-container text-on-secondary-container hover:bg-secondary/20 text-xs font-bold transition cursor-pointer disabled:opacity-50"
                  >
                    <span className="material-symbols-outlined text-[16px]">
                      {uploadingImage ? 'progress_activity' : 'cloud_upload'}
                    </span>
                    <span>{uploadingImage ? 'Uploading...' : 'Upload Image'}</span>
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </div>

                <div className="flex gap-2">
                  <input
                    type="url"
                    value={image}
                    onChange={(e) => setImage(e.target.value)}
                    placeholder="Upload image from device or paste URL..."
                    className="flex-1 bg-surface-container-low px-4 py-2.5 rounded-lg text-body-md text-on-surface outline-none focus:ring-2 focus:ring-primary"
                  />
                  {image && (
                    <div className="relative w-11 h-11 rounded-lg overflow-hidden border border-surface-container shrink-0 bg-surface-container-lowest">
                      <img src={image} alt="Preview" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setImage('')}
                        className="absolute inset-0 bg-black/40 text-white flex items-center justify-center opacity-0 hover:opacity-100 transition"
                        title="Remove image"
                      >
                        <span className="material-symbols-outlined text-[16px]">close</span>
                      </button>
                    </div>
                  )}
                </div>
                <span className="text-[11px] text-on-surface-variant">
                  Click &ldquo;Upload Image&rdquo; to pick a photo from your computer/phone.
                </span>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="font-label-md text-label-md text-on-surface">Short Description</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Fresh morning essentials, milk, butter, and paneer..."
                  className="w-full bg-surface-container-low px-4 py-2 rounded-lg text-body-md text-on-surface outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div className="flex items-center justify-between p-3 rounded-lg bg-surface-container-low">
                <div>
                  <span className="font-title-md text-body-md text-on-surface font-semibold">
                    Category Active
                  </span>
                  <p className="font-body-sm text-[11px] text-on-surface-variant">
                    Show this aisle on storefront navigation
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsActive(!isActive)}
                  className={`w-12 h-6 flex items-center rounded-full p-1 transition-colors cursor-pointer ${
                    isActive ? 'bg-secondary' : 'bg-outline-variant'
                  }`}
                >
                  <div
                    className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                      isActive ? 'translate-x-6' : 'translate-x-0'
                    }`}
                  ></div>
                </button>
              </div>

              <div className="flex items-center justify-end gap-space-sm pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-space-md py-2 rounded-lg text-on-surface hover:bg-surface-container font-label-md text-label-md cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-space-lg py-2 rounded-lg bg-primary text-on-primary hover:bg-primary-container font-label-md text-label-md shadow-md cursor-pointer disabled:opacity-50"
                >
                  {saving ? 'Saving...' : editingCategory ? 'Update Category' : 'Create Category'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Category Confirmation Modal */}
      {categoryToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="w-full max-w-md bg-surface-container-lowest rounded-2xl shadow-2xl overflow-hidden border border-outline-variant/30 animate-in zoom-in-95">
            <div className="p-5 flex flex-col gap-3">
              <div className="w-12 h-12 rounded-xl bg-error-container text-error flex items-center justify-center">
                <span className="material-symbols-outlined text-[26px]">delete_forever</span>
              </div>
              <div>
                <h3 className="text-base font-bold text-on-surface">Delete Category</h3>
                <p className="text-xs text-on-surface-variant mt-1 leading-relaxed">
                  Are you sure you want to delete <strong className="text-on-surface">"{categoryToDelete.name}"</strong>? Any linked products will be safely decoupled and preserved.
                </p>
              </div>
            </div>

            <div className="px-5 py-3.5 bg-surface-container-low border-t border-outline-variant/20 flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setCategoryToDelete(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-on-surface hover:bg-surface-container transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={confirmDeleteCategory}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-error text-on-error hover:bg-error/90 transition shadow-xs cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
              >
                <span className="material-symbols-outlined text-[16px]">
                  {isDeleting ? 'progress_activity' : 'delete'}
                </span>
                <span>{isDeleting ? 'Deleting...' : 'Delete Category'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
