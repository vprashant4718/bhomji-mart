import React, { useState, useEffect, useRef } from 'react';
import {
  apiGetAdminBanners,
  apiCreateBanner,
  apiUpdateBanner,
  apiToggleBannerStatus,
  apiDeleteBanner,
  apiUploadImage,
} from '../lib/api';

interface BannerItem {
  _id: string;
  title: string;
  subtitle?: string;
  badgeText?: string;
  badgeIcon?: string;
  image: string;
  imageAlt?: string;
  primaryCtaText?: string;
  primaryCtaLink?: string;
  secondaryCtaText?: string;
  secondaryCtaLink?: string;
  bgGradient?: string;
  displayOrder: number;
  isActive: boolean;
  startDate?: string;
  endDate?: string;
  createdAt: string;
}

const GRADIENT_OPTIONS = [
  { label: 'Emerald Forest', value: 'from-primary-container via-primary to-emerald-950' },
  { label: 'Deep Mint', value: 'from-emerald-900 via-primary to-primary-container' },
  { label: 'Pantry Ochre', value: 'from-emerald-950 via-secondary to-primary' },
  { label: 'Midnight Teal', value: 'from-primary via-emerald-900 to-emerald-950' },
];

export const Banners: React.FC = () => {
  const [banners, setBanners] = useState<BannerItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBanner, setEditingBanner] = useState<BannerItem | null>(null);

  // Form State
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [badgeText, setBadgeText] = useState('');
  const [badgeIcon, setBadgeIcon] = useState('local_offer');
  const [image, setImage] = useState('');
  const [imageAlt, setImageAlt] = useState('');
  const [primaryCtaText, setPrimaryCtaText] = useState('Shop Now');
  const [primaryCtaLink, setPrimaryCtaLink] = useState('/products');
  const [secondaryCtaText, setSecondaryCtaText] = useState('');
  const [secondaryCtaLink, setSecondaryCtaLink] = useState('');
  const [bgGradient, setBgGradient] = useState(GRADIENT_OPTIONS[0].value);
  const [displayOrder, setDisplayOrder] = useState(0);
  const [isActive, setIsActive] = useState(true);

  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchBanners = async () => {
    try {
      setLoading(true);
      const res = await apiGetAdminBanners();
      if (res.success && res.banners) {
        setBanners(res.banners);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load banners');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBanners();
  }, []);

  const handleOpenCreate = () => {
    setEditingBanner(null);
    setTitle('');
    setSubtitle('');
    setBadgeText('');
    setBadgeIcon('local_offer');
    setImage('https://images.unsplash.com/photo-1542838132-92c53300491e?w=1000&auto=format&fit=crop&q=80');
    setImageAlt('Promotional Grocery Banner');
    setPrimaryCtaText('Shop Now');
    setPrimaryCtaLink('/products');
    setSecondaryCtaText('');
    setSecondaryCtaLink('');
    setBgGradient(GRADIENT_OPTIONS[0].value);
    setDisplayOrder(banners.length + 1);
    setIsActive(true);
    setError(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (banner: BannerItem) => {
    setEditingBanner(banner);
    setTitle(banner.title);
    setSubtitle(banner.subtitle || '');
    setBadgeText(banner.badgeText || '');
    setBadgeIcon(banner.badgeIcon || 'local_offer');
    setImage(banner.image);
    setImageAlt(banner.imageAlt || '');
    setPrimaryCtaText(banner.primaryCtaText || 'Shop Now');
    setPrimaryCtaLink(banner.primaryCtaLink || '/products');
    setSecondaryCtaText(banner.secondaryCtaText || '');
    setSecondaryCtaLink(banner.secondaryCtaLink || '');
    setBgGradient(banner.bgGradient || GRADIENT_OPTIONS[0].value);
    setDisplayOrder(banner.displayOrder || 0);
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
      setError(err.message || 'Failed to upload banner image.');
    } finally {
      setUploadingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setSaving(true);

    try {
      const payload = {
        title,
        subtitle,
        badgeText,
        badgeIcon,
        image,
        imageAlt: imageAlt || title,
        primaryCtaText,
        primaryCtaLink,
        secondaryCtaText: secondaryCtaText.trim() || undefined,
        secondaryCtaLink: secondaryCtaLink.trim() || undefined,
        bgGradient,
        displayOrder: Number(displayOrder),
        isActive,
      };

      if (editingBanner) {
        await apiUpdateBanner(editingBanner._id, payload);
        setSuccessMsg('Banner updated successfully.');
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
      <header className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 border-b border-outline-variant/20 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[20px] text-primary">view_carousel</span>
            <h1 className="text-base sm:text-lg font-bold text-on-surface tracking-tight">
              Homepage Hero &amp; Promotional Banners
            </h1>
          </div>
          <p className="text-xs text-on-surface-variant max-w-2xl mt-0.5">
            Curate carousel slides, promotional headline banners, badges, and shopping destination links for Bhomji Mart customers.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenCreate}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary hover:bg-primary-container text-on-primary text-xs font-bold transition-all shadow-xs cursor-pointer active:scale-95 shrink-0"
        >
          <span className="material-symbols-outlined text-[16px]">add_photo_alternate</span>
          <span>+ New Hero Banner</span>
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
        <div className="flex flex-col justify-between bg-surface-container-lowest p-3 sm:p-3.5 rounded-xl shadow-2xs border border-outline-variant/20">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-on-surface-variant">
            Live Carousel Slides
          </span>
          <div className="flex items-baseline gap-2 mt-0.5">
            <span className="text-base sm:text-lg font-bold text-on-surface">{activeCount}</span>
            <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded-full bg-secondary-container text-on-secondary-container text-[10px] font-bold">
              <span className="w-1 h-1 rounded-full bg-secondary animate-pulse" />
              Active on Storefront
            </span>
          </div>
        </div>

        <div className="flex flex-col justify-between bg-surface-container-lowest p-3 sm:p-3.5 rounded-xl shadow-2xs border border-outline-variant/20">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-on-surface-variant">
            Total Configured Banners
          </span>
          <div className="flex items-baseline gap-2 mt-0.5">
            <span className="text-base sm:text-lg font-bold text-on-surface">{banners.length}</span>
            <span className="text-[10px] text-on-surface-variant">In database collection</span>
          </div>
        </div>

        <div className="flex flex-col justify-between bg-surface-container-lowest p-3 sm:p-3.5 rounded-xl shadow-2xs border border-outline-variant/20">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-on-surface-variant">
            Merchandising Strategy
          </span>
          <div className="flex items-center gap-1 mt-0.5 text-xs text-primary font-bold">
            <span className="material-symbols-outlined text-[16px]">touch_app</span>
            <span>Direct Category &amp; Deals Deep-linking</span>
          </div>
        </div>
      </section>

      {/* 4. Banners Grid / List */}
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
          <h3 className="text-sm font-bold text-on-surface">No Banners Configured</h3>
          <p className="text-xs text-on-surface-variant mt-1">
            Click &ldquo;+ New Hero Banner&rdquo; to create your first promotional banner.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {banners.map((banner) => (
            <div
              key={banner._id}
              className={`flex flex-col rounded-xl bg-surface-container-lowest border transition-all overflow-hidden ${
                banner.isActive
                  ? 'border-outline-variant/30 shadow-xs'
                  : 'border-outline-variant/15 opacity-70'
              }`}
            >
              {/* Banner Visual Preview Box */}
              <div
                className={`p-4 bg-linear-to-r ${banner.bgGradient || 'from-primary-container via-primary to-emerald-950'} text-white relative min-h-[140px] flex items-center justify-between overflow-hidden`}
              >
                <div className="relative z-10 max-w-[65%]">
                  {banner.badgeText && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/20 backdrop-blur-xs text-[10px] font-bold text-white mb-1.5">
                      <span className="material-symbols-outlined text-[12px]">
                        {banner.badgeIcon || 'local_offer'}
                      </span>
                      <span>{banner.badgeText}</span>
                    </span>
                  )}
                  <h4 className="text-xs sm:text-sm font-bold leading-tight line-clamp-2">
                    {banner.title}
                  </h4>
                  {banner.subtitle && (
                    <p className="text-[10px] text-white/80 line-clamp-1 mt-1">
                      {banner.subtitle}
                    </p>
                  )}
                  <div className="flex items-center gap-1.5 mt-2">
                    <span className="px-2 py-0.5 rounded bg-white text-primary text-[10px] font-bold shadow-xs">
                      {banner.primaryCtaText || 'Shop Now'}
                    </span>
                    {banner.secondaryCtaText && (
                      <span className="px-2 py-0.5 rounded bg-white/10 text-white text-[10px] font-medium border border-white/20">
                        {banner.secondaryCtaText}
                      </span>
                    )}
                  </div>
                </div>

                {/* Banner Thumbnail */}
                <div className="w-24 h-24 rounded-lg overflow-hidden shrink-0 border border-white/20 shadow-md">
                  <img
                    src={banner.image}
                    alt={banner.imageAlt || banner.title}
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>

              {/* Banner Meta and Actions Footer */}
              <div className="p-3 flex items-center justify-between gap-2 border-t border-outline-variant/10 text-xs">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-on-surface-variant font-medium">
                    Order: <strong className="font-bold text-on-surface">#{banner.displayOrder}</strong>
                  </span>
                  <span className="text-outline-variant">•</span>
                  <span className="text-[11px] text-on-surface-variant truncate max-w-[120px]">
                    Link: <span className="font-mono text-[10px]">{banner.primaryCtaLink}</span>
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  {/* Status Toggle */}
                  <button
                    type="button"
                    onClick={() => handleToggle(banner)}
                    className={`w-9 h-4.5 flex items-center rounded-full p-0.5 transition-colors cursor-pointer ${
                      banner.isActive ? 'bg-secondary' : 'bg-outline-variant'
                    }`}
                    title={banner.isActive ? 'Deactivate banner' : 'Activate banner'}
                  >
                    <div
                      className={`bg-white w-3.5 h-3.5 rounded-full shadow-md transform transition-transform ${
                        banner.isActive ? 'translate-x-4.5' : 'translate-x-0'
                      }`}
                    />
                  </button>

                  {/* Edit Button */}
                  <button
                    type="button"
                    onClick={() => handleOpenEdit(banner)}
                    className="p-1 text-on-surface-variant hover:text-primary transition-colors cursor-pointer"
                    title="Edit banner"
                  >
                    <span className="material-symbols-outlined text-[16px]">edit</span>
                  </button>

                  {/* Delete Button */}
                  <button
                    type="button"
                    onClick={() => handleDelete(banner)}
                    className="p-1 text-on-surface-variant hover:text-error transition-colors cursor-pointer"
                    title="Delete banner"
                  >
                    <span className="material-symbols-outlined text-[16px]">delete</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 5. Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-surface-container-lowest rounded-2xl shadow-xl border border-outline-variant/30 w-full max-w-xl max-h-[90vh] overflow-y-auto p-4 sm:p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-outline-variant/20 pb-3">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[20px] text-primary">view_carousel</span>
                <h3 className="text-sm sm:text-base font-bold text-on-surface">
                  {editingBanner ? 'Edit Promotional Banner' : 'Create New Promotional Banner'}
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

            <form onSubmit={handleSave} className="flex flex-col gap-3">
              {/* Title */}
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-on-surface">Banner Title *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Fresh groceries. Delivered in 15 minutes."
                  className="w-full bg-surface-container-low px-3 py-1.5 rounded-lg text-xs text-on-surface outline-none focus:ring-2 focus:ring-primary border border-outline-variant/20"
                />
              </div>

              {/* Subtitle */}
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-on-surface">Subtitle / Description</label>
                <textarea
                  rows={2}
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  placeholder="Handpicked at sunrise from regional certified organic growers..."
                  className="w-full bg-surface-container-low px-3 py-1.5 rounded-lg text-xs text-on-surface outline-none focus:ring-2 focus:ring-primary border border-outline-variant/20"
                />
              </div>

              {/* Badge Text & Icon */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-on-surface">Badge Text</label>
                  <input
                    type="text"
                    value={badgeText}
                    onChange={(e) => setBadgeText(e.target.value)}
                    placeholder="e.g. 100% Certified Organic"
                    className="w-full bg-surface-container-low px-3 py-1.5 rounded-lg text-xs text-on-surface outline-none focus:ring-2 focus:ring-primary border border-outline-variant/20"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-on-surface">Badge Icon</label>
                  <select
                    value={badgeIcon}
                    onChange={(e) => setBadgeIcon(e.target.value)}
                    className="w-full bg-surface-container-low px-3 py-1.5 rounded-lg text-xs text-on-surface outline-none focus:ring-2 focus:ring-primary border border-outline-variant/20"
                  >
                    <option value="local_offer">local_offer (Tag)</option>
                    <option value="eco">eco (Organic / Leaf)</option>
                    <option value="egg_alt">egg_alt (Dairy &amp; Breakfast)</option>
                    <option value="grain">grain (Atta &amp; Dals)</option>
                    <option value="cookie">cookie (Snacks)</option>
                    <option value="local_fire_department">local_fire_department (Hot Deal)</option>
                  </select>
                </div>
              </div>

              {/* Image URL & Upload */}
              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-on-surface">Banner Image URL *</label>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploadingImage}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline cursor-pointer disabled:opacity-50"
                  >
                    <span className="material-symbols-outlined text-[13px]">
                      {uploadingImage ? 'progress_activity' : 'cloud_upload'}
                    </span>
                    <span>{uploadingImage ? 'Uploading...' : 'Upload File'}</span>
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
                  placeholder="https://images.unsplash.com/photo-..."
                  className="w-full bg-surface-container-low px-3 py-1.5 rounded-lg text-xs text-on-surface outline-none focus:ring-2 focus:ring-primary border border-outline-variant/20"
                />
              </div>

              {/* CTA 1 (Primary) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-on-surface">Primary CTA Label</label>
                  <input
                    type="text"
                    value={primaryCtaText}
                    onChange={(e) => setPrimaryCtaText(e.target.value)}
                    placeholder="Shop Now"
                    className="w-full bg-surface-container-low px-3 py-1.5 rounded-lg text-xs text-on-surface outline-none focus:ring-2 focus:ring-primary border border-outline-variant/20"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-on-surface">Primary CTA Link</label>
                  <input
                    type="text"
                    value={primaryCtaLink}
                    onChange={(e) => setPrimaryCtaLink(e.target.value)}
                    placeholder="/products?category=fruits-vegetables"
                    className="w-full bg-surface-container-low px-3 py-1.5 rounded-lg text-xs text-on-surface font-mono outline-none focus:ring-2 focus:ring-primary border border-outline-variant/20"
                  />
                </div>
              </div>

              {/* CTA 2 (Secondary) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-on-surface">Secondary CTA Label</label>
                  <input
                    type="text"
                    value={secondaryCtaText}
                    onChange={(e) => setSecondaryCtaText(e.target.value)}
                    placeholder="e.g. Browse Deals"
                    className="w-full bg-surface-container-low px-3 py-1.5 rounded-lg text-xs text-on-surface outline-none focus:ring-2 focus:ring-primary border border-outline-variant/20"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-on-surface">Secondary CTA Link</label>
                  <input
                    type="text"
                    value={secondaryCtaLink}
                    onChange={(e) => setSecondaryCtaLink(e.target.value)}
                    placeholder="/products?isPopular=true"
                    className="w-full bg-surface-container-low px-3 py-1.5 rounded-lg text-xs text-on-surface font-mono outline-none focus:ring-2 focus:ring-primary border border-outline-variant/20"
                  />
                </div>
              </div>

              {/* Gradient & Display Order */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-on-surface">Background Theme</label>
                  <select
                    value={bgGradient}
                    onChange={(e) => setBgGradient(e.target.value)}
                    className="w-full bg-surface-container-low px-3 py-1.5 rounded-lg text-xs text-on-surface outline-none focus:ring-2 focus:ring-primary border border-outline-variant/20"
                  >
                    {GRADIENT_OPTIONS.map((g) => (
                      <option key={g.value} value={g.value}>
                        {g.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-on-surface">Display Sort Order</label>
                  <input
                    type="number"
                    min="1"
                    value={displayOrder}
                    onChange={(e) => setDisplayOrder(Number(e.target.value))}
                    className="w-full bg-surface-container-low px-3 py-1.5 rounded-lg text-xs text-on-surface outline-none focus:ring-2 focus:ring-primary border border-outline-variant/20"
                  />
                </div>
              </div>

              {/* Active Toggle */}
              <div className="flex items-center justify-between p-2.5 rounded-lg bg-surface-container-low mt-1">
                <div className="flex flex-col">
                  <span className="text-xs text-on-surface font-semibold">Active on Storefront</span>
                  <span className="text-[11px] text-on-surface-variant">
                    Customer carousel will cycle through this slide
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsActive(!isActive)}
                  className={`w-10 h-5 flex items-center rounded-full p-0.5 transition-colors cursor-pointer ${
                    isActive ? 'bg-secondary' : 'bg-outline-variant'
                  }`}
                >
                  <div
                    className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                      isActive ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-outline-variant/20 mt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-3 py-1.5 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface text-xs font-semibold transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-1.5 rounded-lg bg-primary hover:bg-primary-container text-on-primary text-xs font-bold transition-all shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {saving ? 'Saving...' : editingBanner ? 'Update Banner' : 'Create Banner'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

