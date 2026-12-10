import React, { useState, useEffect, useRef } from 'react';
import {
  apiCreateProduct,
  apiUpdateProduct,
  apiGetAdminCategories,
  apiUploadImage,
} from '../lib/api';
import type { AdminTab } from '../components/AdminLayout';

interface ProductEditProps {
  product?: any;
  onNavigate: (tab: AdminTab, params?: any) => void;
}

export const ProductEdit: React.FC<ProductEditProps> = ({ product, onNavigate }) => {
  const isEditing = Boolean(product?._id);

  const [categories, setCategories] = useState<any[]>([]);
  const [name, setName] = useState(product?.name || '');
  const [brand, setBrand] = useState(product?.brand || '');
  const [searchKeywords, setSearchKeywords] = useState(
    Array.isArray(product?.searchKeywords) ? product.searchKeywords.join(', ') : ''
  );
  const [aliases, setAliases] = useState(
    Array.isArray(product?.aliases) ? product.aliases.join(', ') : ''
  );
  const [slug, setSlug] = useState(product?.slug || '');
  const [category, setCategory] = useState(
    typeof product?.category === 'object' ? product?.category?._id : product?.category || ''
  );
  const [unit, setUnit] = useState(product?.unit || '1 kg');
  const [mrp, setMrp] = useState(product?.mrp ? String(product.mrp) : '100');
  const [sellingPrice, setSellingPrice] = useState(
    product?.sellingPrice ? String(product.sellingPrice) : '85'
  );
  const [stockQuantity, setStockQuantity] = useState(
    product?.stockQuantity !== undefined ? String(product.stockQuantity) : '50'
  );
  const [description, setDescription] = useState(product?.description || '');
  const [imageUrl, setImageUrl] = useState(product?.images?.[0] || '');
  const [isActive, setIsActive] = useState(product?.isActive ?? true);
  const [isPopular, setIsPopular] = useState(Boolean(product?.isPopular));
  const [isDailyEssential, setIsDailyEssential] = useState(Boolean(product?.isDailyEssential));
  const [isFeatured, setIsFeatured] = useState(Boolean(product?.isFeatured));

  const [isDirty, setIsDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setUploadingImage(true);
      setError(null);
      const selectedCat = categories.find((c) => c._id === category || c.slug === category);
      const catSlug = selectedCat?.slug || 'general';
      const res = await apiUploadImage(file, `products/${catSlug}`);
      if (res.success && res.url) {
        setImageUrl(res.url);
        setIsDirty(true);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to upload product image.');
    } finally {
      setUploadingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  useEffect(() => {
    const loadCats = async () => {
      try {
        const res = await apiGetAdminCategories();
        if (res.success && res.categories) {
          setCategories(res.categories);
          if (!category && res.categories.length > 0) {
            setCategory(res.categories[0]._id);
          }
        }
      } catch (err) {
        console.error(err);
      }
    };
    loadCats();
  }, []);

  // Auto-generate slug from name if creating
  const handleNameChange = (val: string) => {
    setName(val);
    setIsDirty(true);
    if (!isEditing) {
      setSlug(
        val
          .toLowerCase()
          .replace(/[^\w ]+/g, '')
          .replace(/ +/g, '-')
      );
    }
  };

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setSaving(true);

    try {
      const payload = {
        name,
        slug: slug.trim() || undefined,
        category,
        brand: brand.trim() || undefined,
        searchKeywords: searchKeywords
          ? searchKeywords.split(',').map((s: string) => s.trim()).filter(Boolean)
          : [],
        aliases: aliases
          ? aliases.split(',').map((s: string) => s.trim()).filter(Boolean)
          : [],
        unit,
        mrp: Number(mrp),
        sellingPrice: Number(sellingPrice),
        stockQuantity: Number(stockQuantity),
        description,
        images: imageUrl.trim() ? [imageUrl.trim()] : [],
        isActive,
        isPopular,
        isDailyEssential,
        isFeatured,
      };

      if (isEditing) {
        await apiUpdateProduct(product._id, payload);
        setSuccessMsg('SKU updated successfully.');
      } else {
        await apiCreateProduct(payload);
        setSuccessMsg('New product published successfully.');
      }
      setIsDirty(false);
      setTimeout(() => {
        onNavigate('products');
      }, 1000);
    } catch (err: any) {
      setError(err.message || 'Failed to save product SKU');
    } finally {
      setSaving(false);
    }
  };

  const discountPercent =
    Number(mrp) > 0 && Number(sellingPrice) < Number(mrp)
      ? Math.round(((Number(mrp) - Number(sellingPrice)) / Number(mrp)) * 100)
      : 0;

  return (
    <div className="flex flex-col w-full pb-16">
      {/* Unsaved Changes Alert Bar */}
      {isDirty && (
        <div className="sticky top-16 z-30 mb-space-lg flex items-center justify-between rounded-xl bg-surface-container-lowest px-space-md py-space-sm shadow-md border border-outline-variant/30">
          <div className="flex items-center gap-space-sm">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100 text-amber-800">
              <span className="material-symbols-outlined text-[20px]">warning</span>
            </span>
            <div className="flex flex-col">
              <div className="flex items-center gap-space-xs">
                <span className="font-title-md text-title-md text-on-surface font-semibold">
                  Unsaved Changes Detected
                </span>
                <span className="rounded-full bg-amber-100 px-2 py-0.5 font-label-sm text-label-sm text-amber-800">
                  Ready to sync
                </span>
              </div>
              <p className="font-body-sm text-body-sm text-on-surface-variant">
                You have modified SKU pricing or details. Changes will not reflect in dark stores until saved.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-space-sm">
            <button
              onClick={() => onNavigate('products')}
              className="rounded-lg bg-surface-container px-space-md py-2 font-label-md text-label-md text-on-surface transition-colors hover:bg-surface-container-high cursor-pointer"
            >
              Discard Changes
            </button>
            <button
              onClick={() => handleSave()}
              disabled={saving}
              className="flex items-center gap-1.5 rounded-lg bg-primary-container px-space-md py-2 font-label-md text-label-md text-on-primary shadow-sm transition-all hover:bg-primary cursor-pointer disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-[18px]">save</span>
              <span>{saving ? 'Saving...' : 'Quick Save'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Header Section with Metadata Breadcrumb */}
      <div className="mb-space-lg flex flex-col gap-space-sm">
        <div className="flex flex-wrap items-center justify-between gap-space-md">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-space-xs">
              <button
                onClick={() => onNavigate('products')}
                className="inline-flex items-center gap-1 text-xs text-secondary transition-colors hover:text-primary cursor-pointer font-medium"
              >
                <span className="material-symbols-outlined text-[15px]">arrow_back</span>
                <span>Back to Products</span>
              </button>
              <span className="text-outline-variant text-xs">/</span>
              <span className="text-xs text-on-surface-variant">
                {isEditing ? 'Edit SKU' : 'New Product'}
              </span>
              <span className="text-outline-variant text-xs">/</span>
              <span className="text-xs text-on-surface font-semibold">
                {slug || 'draft'}
              </span>
            </div>
            <div className="flex flex-wrap items-baseline gap-space-md">
              <h1 className="text-lg sm:text-xl font-bold text-primary tracking-tight">
                {name || 'Untitled SKU'}
              </h1>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                  isActive
                    ? 'bg-primary-fixed text-on-primary-fixed-variant'
                    : 'bg-surface-container text-on-surface-variant'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${isActive ? 'bg-secondary' : 'bg-outline'}`}
                ></span>
                {isActive ? 'Published • Live' : 'Draft / Inactive'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => onNavigate('products')}
              className="flex items-center gap-1.5 rounded-lg bg-surface-container-lowest px-3 py-1.5 text-xs font-semibold text-on-surface shadow-2xs transition-colors hover:bg-surface-container border border-outline-variant/30 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px]">close</span>
              <span>Cancel</span>
            </button>
            <button
              onClick={() => handleSave()}
              disabled={saving}
              className="flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-1.5 text-xs font-semibold text-on-primary shadow-2xs hover:bg-primary-container transition-all cursor-pointer disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-[16px]">check</span>
              <span>{saving ? 'Saving...' : isEditing ? 'Update SKU' : 'Publish Product'}</span>
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-space-md rounded-lg bg-error-container text-on-error-container font-body-sm text-body-sm flex items-center gap-2">
          <span className="material-symbols-outlined text-[20px] text-error">error</span>
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div className="mb-4 p-space-md rounded-lg bg-secondary-container text-on-secondary-container font-body-sm text-body-sm flex items-center gap-2">
          <span className="material-symbols-outlined text-[20px] text-secondary">check_circle</span>
          <span>{successMsg}</span>
        </div>
      )}

      {/* 2-Column Form Layout */}
      <form onSubmit={handleSave} className="grid grid-cols-1 lg:grid-cols-12 gap-space-lg">
        {/* LEFT COLUMN: Main Form Inputs (8 COLS) */}
        <div className="lg:col-span-8 flex flex-col gap-space-lg">
          {/* Card 1: Basic Information */}
          <div className="bg-surface-container-lowest p-4 sm:p-5 rounded-xl shadow-2xs border border-outline-variant/20 flex flex-col gap-3">
            <h2 className="text-xs sm:text-sm font-bold text-primary border-b border-outline-variant/20 pb-2">
              Basic Product Details
            </h2>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-on-surface">Product Name *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="e.g., Aashirvaad Sharbati Select Whole Wheat Atta"
                className="w-full bg-surface-container-low px-3 py-1.5 rounded-lg text-xs text-on-surface outline-none focus:ring-2 focus:ring-primary border border-outline-variant/20"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-on-surface">Category *</label>
                <select
                  value={category}
                  onChange={(e) => {
                    setCategory(e.target.value);
                    setIsDirty(true);
                  }}
                  className="w-full bg-surface-container-low px-3 py-1.5 rounded-lg text-xs text-on-surface outline-none focus:ring-2 focus:ring-primary border border-outline-variant/20"
                >
                  {categories.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-on-surface">
                  Pack Unit / Quantity *
                </label>
                <input
                  type="text"
                  required
                  value={unit}
                  onChange={(e) => {
                    setUnit(e.target.value);
                    setIsDirty(true);
                  }}
                  placeholder="e.g. 500g, 1 kg, 1 L, Pack of 6"
                  className="w-full bg-surface-container-low px-3 py-1.5 rounded-lg text-xs text-on-surface outline-none focus:ring-2 focus:ring-primary border border-outline-variant/20"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-on-surface">URL Slug / SKU Code</label>
              <input
                type="text"
                value={slug}
                onChange={(e) => {
                  setSlug(e.target.value);
                  setIsDirty(true);
                }}
                placeholder="e.g. aashirvaad-sharbati-atta-1kg"
                className="w-full bg-surface-container-low px-3 py-1.5 rounded-lg text-xs text-on-surface font-mono outline-none focus:ring-2 focus:ring-primary border border-outline-variant/20"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-on-surface">Description &amp; Highlights</label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  setIsDirty(true);
                }}
                placeholder="Nutritional breakdown, cold storage instructions, origin details..."
                className="w-full bg-surface-container-low px-3 py-1.5 rounded-lg text-xs text-on-surface outline-none focus:ring-2 focus:ring-primary border border-outline-variant/20"
              />
            </div>
          </div>

          {/* Card: Intelligent Search, Brand & Discovery */}
          <div className="bg-surface-container-lowest p-4 sm:p-5 rounded-xl shadow-2xs border border-outline-variant/20 flex flex-col gap-3">
            <div className="flex items-center justify-between border-b border-outline-variant/20 pb-2">
              <div className="flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[18px] text-primary">manage_search</span>
                <h2 className="text-xs sm:text-sm font-bold text-primary">
                  Search Merchandising &amp; Synonyms
                </h2>
              </div>
              <span className="text-[10px] text-secondary font-bold bg-secondary-container/40 px-2 py-0.5 rounded-full">
                Blinkit-Grade Search
              </span>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-on-surface">Brand Name</label>
              <input
                type="text"
                value={brand}
                onChange={(e) => {
                  setBrand(e.target.value);
                  setIsDirty(true);
                }}
                placeholder="e.g. Amul, Britannia, Tata, Aashirvaad, Maggi, Coca-Cola"
                className="w-full bg-surface-container-low px-3 py-1.5 rounded-lg text-xs text-on-surface outline-none focus:ring-2 focus:ring-primary border border-outline-variant/20"
              />
              <span className="text-[10px] text-on-surface-variant">
                Customers can search by brand name directly (e.g. searching "amul" shows all Amul products).
              </span>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-on-surface">
                Search Keywords &amp; Indian Colloquial Names (Comma-separated)
              </label>
              <input
                type="text"
                value={searchKeywords}
                onChange={(e) => {
                  setSearchKeywords(e.target.value);
                  setIsDirty(true);
                }}
                placeholder="e.g. doodh, toned milk, cow milk, taaza, dairy"
                className="w-full bg-surface-container-low px-3 py-1.5 rounded-lg text-xs text-on-surface outline-none focus:ring-2 focus:ring-primary border border-outline-variant/20"
              />
              <span className="text-[10px] text-on-surface-variant">
                Include regional terms (Hinglish/Hindi e.g., 'doodh', 'atta', 'chawal', 'tel') to match customer queries.
              </span>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-on-surface">
                Alternative Names &amp; Common Typos (Comma-separated)
              </label>
              <input
                type="text"
                value={aliases}
                onChange={(e) => {
                  setAliases(e.target.value);
                  setIsDirty(true);
                }}
                placeholder="e.g. amulbuter, amulbutter, makhan"
                className="w-full bg-surface-container-low px-3 py-1.5 rounded-lg text-xs text-on-surface outline-none focus:ring-2 focus:ring-primary border border-outline-variant/20"
              />
              <span className="text-[10px] text-on-surface-variant">
                Common spelling mistakes or concatenated queries (e.g., 'amulbuter', 'surfexel').
              </span>
            </div>
          </div>

          {/* Card 2: Pricing & Inventory */}
          <div className="bg-surface-container-lowest p-4 sm:p-5 rounded-xl shadow-2xs border border-outline-variant/20 flex flex-col gap-3">
            <h2 className="text-xs sm:text-sm font-bold text-primary border-b border-outline-variant/20 pb-2">
              Pricing &amp; Live Stock Levels
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-on-surface">Selling Price (₹) *</label>
                <div className="relative">
                  <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant font-bold text-xs">
                    ₹
                  </span>
                  <input
                    type="number"
                    min="0"
                    required
                    value={sellingPrice}
                    onChange={(e) => {
                      setSellingPrice(e.target.value);
                      setIsDirty(true);
                    }}
                    className="w-full bg-surface-container-low pl-6 pr-3 py-1.5 rounded-lg text-xs font-bold text-primary outline-none focus:ring-2 focus:ring-primary border border-outline-variant/20"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-on-surface">MRP (₹) *</label>
                <div className="relative">
                  <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant font-bold text-xs">
                    ₹
                  </span>
                  <input
                    type="number"
                    min="0"
                    required
                    value={mrp}
                    onChange={(e) => {
                      setMrp(e.target.value);
                      setIsDirty(true);
                    }}
                    className="w-full bg-surface-container-low pl-6 pr-3 py-1.5 rounded-lg text-xs text-on-surface outline-none focus:ring-2 focus:ring-primary border border-outline-variant/20"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-on-surface">Current Stock Units *</label>
                <input
                  type="number"
                  min="0"
                  required
                  value={stockQuantity}
                  onChange={(e) => {
                    setStockQuantity(e.target.value);
                    setIsDirty(true);
                  }}
                  className="w-full bg-surface-container-low px-3 py-1.5 rounded-lg text-xs font-bold text-on-surface outline-none focus:ring-2 focus:ring-primary border border-outline-variant/20"
                />
              </div>
            </div>

            {discountPercent > 0 && (
              <div className="flex items-center gap-2 p-2.5 bg-secondary-container/30 rounded-lg text-on-secondary-container text-xs">
                <span className="material-symbols-outlined text-[16px] text-secondary">percent</span>
                <span>
                  Customer Discount: <strong className="font-bold">{discountPercent}% OFF</strong> (Saved ₹
                  {Number(mrp) - Number(sellingPrice)} per unit)
                </span>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Media & Settings (4 COLS) */}
        <div className="lg:col-span-4 flex flex-col gap-space-lg">
          {/* Media Card */}
          <div className="bg-surface-container-lowest p-4 sm:p-5 rounded-xl shadow-2xs border border-outline-variant/20 flex flex-col gap-3">
            <h2 className="text-xs sm:text-sm font-bold text-primary border-b border-outline-variant/20 pb-2">
              Product Imagery
            </h2>

            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-on-surface">Product Image</label>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingImage}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-secondary-container text-on-secondary-container hover:bg-secondary/20 text-xs font-semibold transition cursor-pointer disabled:opacity-50"
                >
                  <span className="material-symbols-outlined text-[14px]">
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
                  value={imageUrl}
                  onChange={(e) => {
                    setImageUrl(e.target.value);
                    setIsDirty(true);
                  }}
                  placeholder="Upload image from device or paste URL..."
                  className="w-full bg-surface-container-low px-3 py-1.5 rounded-lg text-xs text-on-surface outline-none focus:ring-2 focus:ring-primary border border-outline-variant/20"
                />
              </div>
              <span className="text-[10px] text-on-surface-variant">
                Upload JPG/PNG from device or paste image URL.
              </span>
            </div>

            {/* Image Preview Box */}
            <div className="w-full aspect-square rounded-xl bg-surface-container-low border border-outline-variant/30 flex items-center justify-center overflow-hidden relative">
              {imageUrl ? (
                <img
                  src={imageUrl}
                  alt="Product preview"
                  className="w-full h-full object-contain p-3"
                  onError={(e) => {
                    (e.target as any).src =
                      'https://images.unsplash.com/photo-1542838132-92c53300491e?w=500&auto=format&fit=crop&q=80';
                  }}
                />
              ) : (
                <div className="flex flex-col items-center justify-center text-outline gap-1.5 p-4 text-center">
                  <span className="material-symbols-outlined text-[36px]">add_photo_alternate</span>
                  <span className="text-xs text-on-surface-variant">
                    Enter valid image URL to preview product asset
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Visibility & Merchandising Card */}
          <div className="bg-surface-container-lowest p-4 sm:p-5 rounded-xl shadow-2xs border border-outline-variant/20 flex flex-col gap-3">
            <h2 className="text-xs sm:text-sm font-bold text-primary border-b border-outline-variant/20 pb-2">
              Visibility &amp; Merchandising Placement
            </h2>

            {/* Storefront Active Toggle */}
            <div className="flex items-center justify-between p-2.5 rounded-lg bg-surface-container-low">
              <div className="flex flex-col">
                <span className="text-xs text-on-surface font-semibold">
                  Publish to Storefront
                </span>
                <span className="text-[11px] text-on-surface-variant">
                  Visible to retail grocery customers
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsActive(!isActive);
                  setIsDirty(true);
                }}
                className={`w-10 h-5 flex items-center rounded-full p-0.5 transition-colors cursor-pointer ${
                  isActive ? 'bg-secondary' : 'bg-outline-variant'
                }`}
              >
                <div
                  className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                    isActive ? 'translate-x-5' : 'translate-x-0'
                  }`}
                ></div>
              </button>
            </div>

            {/* Bestseller Toggle */}
            <div className="flex items-center justify-between p-2.5 rounded-lg bg-surface-container-low">
              <div className="flex flex-col pr-2">
                <div className="flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[15px] text-amber-600">award_star</span>
                  <span className="text-xs text-on-surface font-semibold">
                    Bestseller / Customer Favorite
                  </span>
                </div>
                <span className="text-[11px] text-on-surface-variant">
                  Feature in homepage &ldquo;Bestsellers — Most Loved Products&rdquo; shelf
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsPopular(!isPopular);
                  setIsDirty(true);
                }}
                className={`w-10 h-5 flex items-center rounded-full p-0.5 transition-colors cursor-pointer shrink-0 ${
                  isPopular ? 'bg-secondary' : 'bg-outline-variant'
                }`}
              >
                <div
                  className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                    isPopular ? 'translate-x-5' : 'translate-x-0'
                  }`}
                ></div>
              </button>
            </div>

            {/* Everyday Essential Toggle */}
            <div className="flex items-center justify-between p-2.5 rounded-lg bg-surface-container-low">
              <div className="flex flex-col pr-2">
                <div className="flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[15px] text-emerald-600">kitchen</span>
                  <span className="text-xs text-on-surface font-semibold">
                    Everyday Kitchen Essential
                  </span>
                </div>
                <span className="text-[11px] text-on-surface-variant">
                  Place in homepage &ldquo;Everyday Essentials&rdquo; staples shelf (Milk, Atta, Ghee, Bread)
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsDailyEssential(!isDailyEssential);
                  setIsDirty(true);
                }}
                className={`w-10 h-5 flex items-center rounded-full p-0.5 transition-colors cursor-pointer shrink-0 ${
                  isDailyEssential ? 'bg-secondary' : 'bg-outline-variant'
                }`}
              >
                <div
                  className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                    isDailyEssential ? 'translate-x-5' : 'translate-x-0'
                  }`}
                ></div>
              </button>
            </div>

            {/* Featured Showcase Toggle */}
            <div className="flex items-center justify-between p-2.5 rounded-lg bg-surface-container-low">
              <div className="flex flex-col pr-2">
                <div className="flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[15px] text-sky-600">star</span>
                  <span className="text-xs text-on-surface font-semibold">
                    Featured Discovery
                  </span>
                </div>
                <span className="text-[11px] text-on-surface-variant">
                  Priority merchandising rank in aisle exploration
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsFeatured(!isFeatured);
                  setIsDirty(true);
                }}
                className={`w-10 h-5 flex items-center rounded-full p-0.5 transition-colors cursor-pointer shrink-0 ${
                  isFeatured ? 'bg-secondary' : 'bg-outline-variant'
                }`}
              >
                <div
                  className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                    isFeatured ? 'translate-x-5' : 'translate-x-0'
                  }`}
                ></div>
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};
