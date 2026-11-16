import React, { useState, useEffect, useRef } from 'react';
import {
  apiGetAdminBanners,
  apiCreateBanner,
  apiUpdateBanner,
  apiToggleBannerStatus,
  apiDeleteBanner,
  apiUploadImage,
} from '../lib/api';
import { Pagination } from '../components/common/Pagination';

interface BannerItem {
  _id: string;
  title: string;
  image: string;
  imageAlt?: string;
  link?: string;
  primaryCtaLink?: string;
  displayOrder: number;
  isActive: boolean;
  createdAt: string;
}

const LINK_PRESETS = [
  { label: 'All Products', value: '/products' },
  { label: 'Fruits & Veggies', value: '/products?category=fruits-vegetables' },
  { label: 'Dairy & Breads', value: '/products?category=dairy-bread-eggs' },
  { label: 'Atta, Rice & Dals', value: '/products?category=atta-rice-dals' },
  { label: 'Snacks & Munchies', value: '/products?category=snacks-munchies' },
  { label: 'Oils & Masalas', value: '/products?category=oils-masalas' },
  { label: 'Trending Deals', value: '/products?isPopular=true' },
];

export const Banners: React.FC = () => {
  const [banners, setBanners] = useState<BannerItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBanner, setEditingBanner] = useState<BannerItem | null>(null);

  // Pagination states
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(8);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  // Form State
  const [title, setTitle] = useState('');
  const [image, setImage] = useState('');
  const [link, setLink] = useState('/products');
  const [displayOrder, setDisplayOrder] = useState(1);
  const [isActive, setIsActive] = useState(true);

  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchBanners = async (targetPage = page, targetLimit = limit) => {
    try {
      setLoading(true);
      const res = await apiGetAdminBanners({ page: targetPage, limit: targetLimit });
      if (res.success && res.banners) {
        setBanners(res.banners);
        if (res.pagination) {
          setTotalPages(res.pagination.pages);
          setTotalCount(res.pagination.total);
          setPage(res.pagination.page);
        } else {
          setTotalPages(1);
          setTotalCount(res.banners.length);
        }
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load banners');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBanners(page, limit);
  }, []);

  const handlePageChange = (newPage: number) => {
    setPage(newPage);
    fetchBanners(newPage, limit);
  };

  const handleLimitChange = (newLimit: number) => {
    setLimit(newLimit);
    setPage(1);
    fetchBanners(1, newLimit);
  };

  const handleOpenCreate = () => {
    setEditingBanner(null);
    setTitle('');
    setImage('https://images.unsplash.com/photo-1542838132-92c53300491e?w=1600&h=500&fit=crop&q=80');
    setLink('/products');
    setDisplayOrder(banners.length + 1);
    setIsActive(true);
    setError(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (banner: BannerItem) => {
    setEditingBanner(banner);
    setTitle(banner.title);
    setImage(banner.image);
    setLink(banner.link || banner.primaryCtaLink || '/products');
    setDisplayOrder(banner.displayOrder || 1);
    setIsActive(banner.isActive);
    setError(null);
    setModalOpen(true);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setUploadingImage(true);
      setError(null);
      const res = await apiUploadImage(file, 'banners');
      if (res.success && res.url) {
        setImage(res.url);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to upload poster image.');
    } finally {
      setUploadingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!image.trim()) {
      setError('Banner image is required');
      return;
    }

    setError(null);
    setSuccessMsg(null);
    setSaving(true);

    try {
      const destinationLink = link.trim() || '/products';
      const payload = {
        title: title.trim() || 'Promotional Poster',
        image: image.trim(),
        imageAlt: title.trim() || 'Bhomji Mart Promotional Offer',
        link: destinationLink,
        primaryCtaLink: destinationLink,
        displayOrder: Number(displayOrder) || 1,
        isActive,
      };

      if (editingBanner) {
        await apiUpdateBanner(editingBanner._id, payload);
        setSuccessMsg('Banner poster updated successfully.');
      } else {
        await apiCreateBanner(payload);
        setSuccessMsg('New promotional banner created successfully.');
      }

      setModalOpen(false);
      fetchBanners();
    } catch (err: any) {
      setError(err.message || 'Failed to save banner');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (banner: BannerItem) => {
    try {
      await apiToggleBannerStatus(banner._id);
      setBanners((prev) =>
        prev.map((b) => (b._id === banner._id ? { ...b, isActive: !b.isActive } : b))
      );
      setSuccessMsg(`Banner ${!banner.isActive ? 'activated' : 'deactivated'}.`);
    } catch (err: any) {
      setError(err.message || 'Failed to toggle banner status');
    }
  };

  const handleDelete = async (banner: BannerItem) => {
    if (!window.confirm(`Are you sure you want to delete banner "${banner.title}"?`)) return;

    try {
      await apiDeleteBanner(banner._id);
      setBanners((prev) => prev.filter((b) => b._id !== banner._id));
      setSuccessMsg('Banner deleted successfully.');
    } catch (err: any) {
      setError(err.message || 'Failed to delete banner');
    }
  };

  const activeCount = banners.filter((b) => b.isActive).length;

  return (
    <div className="flex flex-col gap-4 sm:gap-6 pb-12 w-full animate-in fade-in">
      {/* 1. Header Bar */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-outline-variant/20 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[22px] text-primary">view_carousel</span>
            <h1 className="text-base sm:text-lg font-bold text-on-surface tracking-tight">
              Homepage Carousel Posters (16:5 / 15:5)
            </h1>
          </div>
          <p className="text-xs text-on-surface-variant max-w-2xl mt-0.5">
            Manage custom designed advertisement posters created by mart staff. Each poster links to a category or search page without any HTML buttons or overlays.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenCreate}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary hover:bg-primary-container text-on-primary text-xs font-bold transition-all shadow-xs cursor-pointer active:scale-95 shrink-0 self-start sm:self-auto"
        >
          <span className="material-symbols-outlined text-[18px]">add_photo_alternate</span>
          <span>+ Upload New Poster</span>
        </button>
      </header>

      {/* 2. Success & Error Feedback */}
      {successMsg && (
        <div className="p-3 bg-secondary-container/60 text-secondary border border-secondary-container rounded-xl flex items-center gap-2 text-xs font-bold animate-in fade-in">
          <span className="material-symbols-outlined text-[18px]">check_circle</span>
          <span>{successMsg}</span>
        </div>
      )}
      {error && (
        <div className="p-3 bg-error-container/60 text-on-error-container border border-error/20 rounded-xl flex items-center gap-2 text-xs font-bold animate-in fade-in">
          <span className="material-symbols-outlined text-[18px] text-error">error</span>
          <span>{error}</span>
        </div>
      )}

      {/* 3. KPI Summary Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="flex flex-col justify-between bg-surface-container-lowest p-3.5 rounded-xl shadow-2xs border border-outline-variant/20">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-on-surface-variant">
            Live Carousel Slides
          </span>
          <div className="flex items-baseline gap-2 mt-0.5">
            <span className="text-base sm:text-lg font-bold text-on-surface">{activeCount}</span>
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-secondary-container text-on-secondary-container text-[10px] font-bold">
              <span className="w-1.5 h-1.5 rounded-full bg-secondary animate-pulse" />
              Active in Storefront
            </span>
          </div>
        </div>

        <div className="flex flex-col justify-between bg-surface-container-lowest p-3.5 rounded-xl shadow-2xs border border-outline-variant/20">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-on-surface-variant">
            Total Posters in Database
          </span>
          <div className="flex items-baseline gap-2 mt-0.5">
            <span className="text-base sm:text-lg font-bold text-on-surface">{banners.length}</span>
            <span className="text-[10px] text-on-surface-variant">Total uploaded banners</span>
          </div>
        </div>

        <div className="flex flex-col justify-between bg-surface-container-lowest p-3.5 rounded-xl shadow-2xs border border-outline-variant/20">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-on-surface-variant">
            Poster Design Ratio
          </span>
          <div className="flex items-center gap-1.5 mt-0.5 text-xs text-primary font-bold">
            <span className="material-symbols-outlined text-[18px]">aspect_ratio</span>
            <span>16:5 (or 15:5) • Pure Image Posters</span>
          </div>
        </div>
      </section>

      {/* 4. Poster Grid */}
      {loading ? (
        <div className="py-12 flex flex-col items-center justify-center text-on-surface-variant">
          <span className="material-symbols-outlined text-[32px] text-primary animate-spin mb-2">
            progress_activity
          </span>
          <p className="text-xs">Loading homepage banners...</p>
        </div>
      ) : banners.length === 0 ? (
        <div className="p-8 text-center bg-surface-container-lowest rounded-xl border border-outline-variant/20">
          <span className="material-symbols-outlined text-[36px] text-on-surface-variant mb-2">
            view_carousel
          </span>
          <h3 className="text-sm font-bold text-on-surface">No Carousel Posters Yet</h3>
          <p className="text-xs text-on-surface-variant mt-1">
            Click &ldquo;+ Upload New Poster&rdquo; to add your first 16:5 advertisement banner.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {banners.map((banner) => {
            const destination = banner.link || banner.primaryCtaLink || '/products';
            return (
              <div
                key={banner._id}
                className={`flex flex-col rounded-2xl bg-surface-container-lowest border transition-all overflow-hidden ${
                  banner.isActive
                    ? 'border-outline-variant/30 shadow-xs'
                    : 'border-outline-variant/15 opacity-70 bg-surface-container-low/50'
                }`}
              >
                {/* 16:5 Visual Poster Card */}
                <div className="relative w-full aspect-[16/5] bg-surface-container overflow-hidden group">
                  <img
                    src={banner.image}
                    alt={banner.title}
                    className="w-full h-full object-cover object-center group-hover:scale-[1.02] transition-transform duration-500"
                  />
                  <div className="absolute top-2 left-2 flex items-center gap-1.5 z-10">
                    <span className="bg-black/75 backdrop-blur-md text-white text-[10px] font-bold px-2 py-0.5 rounded-md shadow-xs">
                      #{banner.displayOrder}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-md backdrop-blur-md shadow-xs ${
                        banner.isActive
                          ? 'bg-emerald-600/90 text-white'
                          : 'bg-zinc-700/90 text-zinc-200'
                      }`}
                    >
                      {banner.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                </div>

                {/* Card Meta & Controls */}
                <div className="p-3.5 flex flex-col gap-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <h4 className="text-xs sm:text-sm font-bold text-on-surface truncate">
                        {banner.title}
                      </h4>
                      <div className="flex items-center gap-1.5 mt-1 text-[11px] text-on-surface-variant font-mono truncate">
                        <span className="material-symbols-outlined text-[14px] text-primary shrink-0">
                          link
                        </span>
                        <span className="truncate">{destination}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {/* Active Status Switch */}
                      <button
                        type="button"
                        onClick={() => handleToggle(banner)}
                        className={`w-9 h-5 flex items-center rounded-full p-0.5 transition-colors cursor-pointer ${
                          banner.isActive ? 'bg-secondary' : 'bg-outline-variant'
                        }`}
                        title={banner.isActive ? 'Deactivate on storefront' : 'Activate on storefront'}
                      >
                        <div
                          className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                            banner.isActive ? 'translate-x-4' : 'translate-x-0'
                          }`}
                        />
                      </button>

                      {/* Edit Button */}
                      <button
                        type="button"
                        onClick={() => handleOpenEdit(banner)}
                        className="p-1.5 text-on-surface-variant hover:text-primary transition-colors cursor-pointer rounded-lg hover:bg-surface-container"
                        title="Edit poster"
                      >
                        <span className="material-symbols-outlined text-[18px]">edit</span>
                      </button>

                      {/* Delete Button */}
                      <button
                        type="button"
                        onClick={() => handleDelete(banner)}
                        className="p-1.5 text-on-surface-variant hover:text-error transition-colors cursor-pointer rounded-lg hover:bg-error-container/30"
                        title="Delete poster"
                      >
                        <span className="material-symbols-outlined text-[18px]">delete</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Pagination
        currentPage={page}
        totalPages={totalPages}
        totalItems={totalCount}
        itemsPerPage={limit}
        onPageChange={handlePageChange}
        onItemsPerPageChange={handleLimitChange}
        pageSizeOptions={[4, 8, 16, 32]}
      />

      {/* 5. Create / Edit Poster Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-surface-container-lowest rounded-2xl shadow-xl border border-outline-variant/30 w-full max-w-xl max-h-[92vh] overflow-y-auto p-4 sm:p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-outline-variant/20 pb-3">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[20px] text-primary">view_carousel</span>
                <h3 className="text-sm sm:text-base font-bold text-on-surface">
                  {editingBanner ? 'Edit Carousel Poster' : 'Upload New Carousel Poster'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 rounded-lg text-on-surface-variant hover:text-on-surface cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>

            {/* Poster Aspect Ratio Notice */}
            <div className="p-3 bg-secondary-container/40 rounded-xl border border-secondary/20 flex items-start gap-2 text-xs text-on-surface">
              <span className="material-symbols-outlined text-[18px] text-secondary shrink-0 mt-0.5">
                info
              </span>
              <div>
                <p className="font-bold text-secondary">
                  Recommended Banner Size: 16:5 (or 15:5)
                </p>
                <p className="text-[11px] text-on-surface-variant mt-0.5">
                  e.g., <strong>1600 × 500 px</strong> or <strong>1500 × 500 px</strong>. All text, product images, discounts, and brand designs should be baked directly into the poster image. No HTML buttons or text overlays will be added over the image.
                </p>
              </div>
            </div>

            <form onSubmit={handleSave} className="flex flex-col gap-3.5">
              {/* Poster Title / Name */}
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-on-surface">
                  Poster Name / Title *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Weekend Mega Grocery Sale or Farm Fresh Veggies"
                  className="w-full bg-surface-container-low px-3 py-2 rounded-lg text-xs text-on-surface outline-none focus:ring-2 focus:ring-primary border border-outline-variant/20"
                />
              </div>

              {/* Image URL & Upload */}
              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-on-surface">
                    Poster Image URL *
                  </label>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploadingImage}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline cursor-pointer disabled:opacity-50"
                  >
                    <span className="material-symbols-outlined text-[14px]">
                      {uploadingImage ? 'progress_activity' : 'cloud_upload'}
                    </span>
                    <span>{uploadingImage ? 'Uploading image...' : 'Upload Image File'}</span>
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </div>
                <input
                  type="url"
                  required
                  value={image}
                  onChange={(e) => setImage(e.target.value)}
                  placeholder="https://... (or click Upload Image File above)"
                  className="w-full bg-surface-container-low px-3 py-2 rounded-lg text-xs text-on-surface outline-none focus:ring-2 focus:ring-primary border border-outline-variant/20"
                />
              </div>

              {/* Live 16:5 Preview */}
              {image && (
                <div className="flex flex-col gap-1">
                  <span className="text-[11px] font-semibold text-on-surface-variant">
                    Storefront Live Preview (16:5 Aspect Ratio):
                  </span>
                  <div className="relative w-full aspect-[16/5] rounded-xl overflow-hidden border border-outline-variant/30 bg-surface-container shadow-xs">
                    <img
                      src={image}
                      alt="Preview"
                      className="w-full h-full object-cover object-center"
                      onError={(e) => {
                        (e.target as HTMLElement).style.display = 'none';
                      }}
                    />
                  </div>
                </div>
              )}

              {/* Destination Link */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-on-surface">
                  Destination Link (When Customer Clicks Banner) *
                </label>
                <input
                  type="text"
                  required
                  value={link}
                  onChange={(e) => setLink(e.target.value)}
                  placeholder="/products?category=snacks-munchies"
                  className="w-full bg-surface-container-low px-3 py-2 rounded-lg text-xs text-on-surface font-mono outline-none focus:ring-2 focus:ring-primary border border-outline-variant/20"
                />

                {/* Link Preset Chips */}
                <div className="flex flex-wrap items-center gap-1.5 mt-1">
                  <span className="text-[10px] text-on-surface-variant font-semibold">Presets:</span>
                  {LINK_PRESETS.map((preset) => (
                    <button
                      key={preset.value}
                      type="button"
                      onClick={() => setLink(preset.value)}
                      className={`text-[10px] px-2 py-0.5 rounded-md border transition-all cursor-pointer ${
                        link === preset.value
                          ? 'bg-primary text-on-primary border-primary font-bold'
                          : 'bg-surface-container hover:bg-surface-container-high text-on-surface-variant border-outline-variant/20'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Display Order & Active Toggle */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-on-surface">Display Sort Order</label>
                  <input
                    type="number"
                    min="1"
                    value={displayOrder}
                    onChange={(e) => setDisplayOrder(Number(e.target.value))}
                    className="w-full bg-surface-container-low px-3 py-2 rounded-lg text-xs text-on-surface outline-none focus:ring-2 focus:ring-primary border border-outline-variant/20"
                  />
                  <span className="text-[10px] text-on-surface-variant">
                    Lower numbers (e.g. 1) show first in the carousel.
                  </span>
                </div>

                <div className="flex items-center justify-between p-3 rounded-lg bg-surface-container-low border border-outline-variant/20 self-start">
                  <div className="flex flex-col">
                    <span className="text-xs text-on-surface font-semibold">Active on Storefront</span>
                    <span className="text-[10px] text-on-surface-variant">
                      Show in homepage carousel
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsActive(!isActive)}
                    className={`w-9 h-5 flex items-center rounded-full p-0.5 transition-colors cursor-pointer ${
                      isActive ? 'bg-secondary' : 'bg-outline-variant'
                    }`}
                  >
                    <div
                      className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                        isActive ? 'translate-x-4' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-outline-variant/20 mt-1">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-3.5 py-2 rounded-xl bg-surface-container hover:bg-surface-container-high text-on-surface text-xs font-semibold transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-xl bg-primary hover:bg-primary-container text-on-primary text-xs font-bold transition-all shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {saving ? 'Saving...' : editingBanner ? 'Save Changes' : 'Upload Poster'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
