import React, { useState, useEffect, useMemo } from 'react';
import {
  apiGetPromotions,
  apiCreatePromotion,
  apiUpdatePromotion,
  apiTogglePromotionStatus,
  apiDeletePromotion,
  apiGetAdminCategories,
  apiGetAdminProducts,
} from '../lib/api';

interface CategoryOption {
  _id: string;
  name: string;
  slug: string;
  image?: string;
}

interface ProductOption {
  _id: string;
  name: string;
  sellingPrice: number;
  mrp: number;
  unit: string;
}

interface PromotionItem {
  _id: string;
  title: string;
  description?: string;
  type: 'CAMPAIGN' | 'COUPON';
  code?: string;
  discountType: 'percentage' | 'flat';
  discountValue: number;
  maxDiscountAmount?: number;
  minOrderValue?: number;
  targetType: 'CATEGORY' | 'PRODUCT' | 'ALL';
  targetCategories?: CategoryOption[];
  targetProducts?: ProductOption[];
  badgeText: string;
  badgeColor?: string;
  startDate: string;
  endDate?: string;
  usageLimit?: number;
  usedCount: number;
  isActive: boolean;
  createdAt: string;
}

const BADGE_PRESETS = [
  '⚡ FLASH DEAL',
  '🔥 SUPER SAVER',
  '🌿 WEEKEND SPECIAL',
  '💥 CRAZY DEALS',
  '🏷️ MEGA VALUE',
  '🥛 MORNING HARVEST',
  '🌾 PANTRY SAVER',
];

export const Discounts: React.FC = () => {
  const [promotions, setPromotions] = useState<PromotionItem[]>([]);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Filters
  const [activeTab, setActiveTab] = useState<'ALL' | 'CAMPAIGN' | 'COUPON'>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPromotion, setEditingPromotion] = useState<PromotionItem | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Form Fields
  const [formType, setFormType] = useState<'CAMPAIGN' | 'COUPON'>('CAMPAIGN');
  const [formTitle, setFormTitle] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formCode, setFormCode] = useState('');
  const [formDiscountType, setFormDiscountType] = useState<'percentage' | 'flat'>('percentage');
  const [formDiscountValue, setFormDiscountValue] = useState<number | string>(15);
  const [formMaxDiscount, setFormMaxDiscount] = useState<number | string>('');
  const [formMinOrder, setFormMinOrder] = useState<number | string>('');
  const [formTargetType, setFormTargetType] = useState<'CATEGORY' | 'PRODUCT' | 'ALL'>('CATEGORY');
  const [formSelectedCategories, setFormSelectedCategories] = useState<string[]>([]);
  const [formSelectedProducts, setFormSelectedProducts] = useState<string[]>([]);
  const [formBadgeText, setFormBadgeText] = useState('⚡ FLASH DEAL');
  const [formBadgeColor, setFormBadgeColor] = useState('#14532d');
  const [formStartDate, setFormStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [formEndDate, setFormEndDate] = useState(
    new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
  );
  const [formUsageLimit, setFormUsageLimit] = useState<number | string>('');
  const [formIsActive, setFormIsActive] = useState(true);

  // Load initial data
  const loadData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [promoRes, catRes, prodRes] = await Promise.allSettled([
        apiGetPromotions({
          type: activeTab !== 'ALL' ? activeTab : undefined,
          status: statusFilter !== 'all' ? statusFilter : undefined,
          search: searchQuery.trim() || undefined,
        }),
        apiGetAdminCategories(),
        apiGetAdminProducts(),
      ]);

      if (promoRes.status === 'fulfilled' && promoRes.value.success) {
        setPromotions(promoRes.value.promotions || []);
      }
      if (catRes.status === 'fulfilled' && catRes.value.success) {
        setCategories(catRes.value.categories || []);
      }
      if (prodRes.status === 'fulfilled' && prodRes.value.success) {
        setProducts(prodRes.value.products || []);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load promotions');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [activeTab, statusFilter, searchQuery]);

  // Open modal for Create
  const handleOpenCreate = (type: 'CAMPAIGN' | 'COUPON' = 'CAMPAIGN') => {
    setEditingPromotion(null);
    setFormType(type);
    setFormTitle('');
    setFormDescription('');
    setFormCode(type === 'COUPON' ? 'SALE20' : '');
    setFormDiscountType('percentage');
    setFormDiscountValue(15);
    setFormMaxDiscount('');
    setFormMinOrder(type === 'COUPON' ? 299 : '');
    setFormTargetType('CATEGORY');
    setFormSelectedCategories(categories.length > 0 ? [categories[0]._id] : []);
    setFormSelectedProducts(products.length > 0 ? [products[0]._id] : []);
    setFormBadgeText(type === 'CAMPAIGN' ? '⚡ FLASH DEAL' : '🏷️ DISCOUNT');
    setFormBadgeColor('#14532d');
    setFormStartDate(new Date().toISOString().slice(0, 10));
    setFormEndDate(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10));
    setFormUsageLimit(type === 'COUPON' ? 500 : '');
    setFormIsActive(true);
    setIsModalOpen(true);
  };

  // Open modal for Edit
  const handleOpenEdit = (promo: PromotionItem) => {
    setEditingPromotion(promo);
    setFormType(promo.type);
    setFormTitle(promo.title);
    setFormDescription(promo.description || '');
    setFormCode(promo.code || '');
    setFormDiscountType(promo.discountType);
    setFormDiscountValue(promo.discountValue);
    setFormMaxDiscount(promo.maxDiscountAmount || '');
    setFormMinOrder(promo.minOrderValue || '');
    setFormTargetType(promo.targetType);
    setFormSelectedCategories(
      promo.targetCategories ? promo.targetCategories.map((c) => c._id) : []
    );
    setFormSelectedProducts(
      promo.targetProducts ? promo.targetProducts.map((p) => p._id) : []
    );
    setFormBadgeText(promo.badgeText || '⚡ FLASH DEAL');
    setFormBadgeColor(promo.badgeColor || '#14532d');
    setFormStartDate(
      promo.startDate ? new Date(promo.startDate).toISOString().slice(0, 10) : ''
    );
    setFormEndDate(promo.endDate ? new Date(promo.endDate).toISOString().slice(0, 10) : '');
    setFormUsageLimit(promo.usageLimit || '');
    setFormIsActive(promo.isActive);
    setIsModalOpen(true);
  };

  // Toggle active status
  const handleToggle = async (id: string) => {
    try {
      const res = await apiTogglePromotionStatus(id);
      if (res.success) {
        setPromotions((prev) =>
          prev.map((p) => (p._id === id ? { ...p, isActive: res.isActive } : p))
        );
        setSuccessMsg(res.message);
        setTimeout(() => setSuccessMsg(null), 3000);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to toggle status');
      setTimeout(() => setError(null), 3000);
    }
  };

  // Delete promotion
  const handleDelete = async (id: string, title: string) => {
    if (!window.confirm(`Are you sure you want to permanently delete "${title}"?`)) return;
    try {
      await apiDeletePromotion(id);
      setPromotions((prev) => prev.filter((p) => p._id !== id));
      setSuccessMsg('Promotion deleted successfully.');
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err: any) {
      setError(err.message || 'Failed to delete promotion');
    }
  };

  // Save Modal Form
  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) {
      alert('Please provide a title');
      return;
    }
    if (formType === 'COUPON' && !formCode.trim()) {
      alert('Please provide a promo code for coupons');
      return;
    }

    setIsSaving(true);
    try {
      const payload: any = {
        title: formTitle.trim(),
        description: formDescription.trim(),
        type: formType,
        code: formType === 'COUPON' ? formCode.trim().toUpperCase() : undefined,
        discountType: formDiscountType,
        discountValue: Number(formDiscountValue),
        maxDiscountAmount: formMaxDiscount ? Number(formMaxDiscount) : undefined,
        minOrderValue: formMinOrder ? Number(formMinOrder) : 0,
        targetType: formTargetType,
        targetCategories: formTargetType === 'CATEGORY' ? formSelectedCategories : [],
        targetProducts: formTargetType === 'PRODUCT' ? formSelectedProducts : [],
        badgeText: formBadgeText.trim(),
        badgeColor: formBadgeColor,
        startDate: formStartDate ? new Date(formStartDate) : new Date(),
        endDate: formEndDate ? new Date(formEndDate) : undefined,
        usageLimit: formUsageLimit ? Number(formUsageLimit) : undefined,
        isActive: formIsActive,
      };

      if (editingPromotion) {
        const res = await apiUpdatePromotion(editingPromotion._id, payload);
        if (res.success) {
          setSuccessMsg('Promotion updated successfully!');
          setIsModalOpen(false);
          loadData();
        }
      } else {
        const res = await apiCreatePromotion(payload);
        if (res.success) {
          setSuccessMsg('Promotion created and activated successfully!');
          setIsModalOpen(false);
          loadData();
        }
      }
      setTimeout(() => setSuccessMsg(null), 3500);
    } catch (err: any) {
      alert(err.message || 'Failed to save promotion');
    } finally {
      setIsSaving(false);
    }
  };

  // Stats calculation
  const stats = useMemo(() => {
    const campaignsCount = promotions.filter((p) => p.type === 'CAMPAIGN' && p.isActive).length;
    const couponsCount = promotions.filter((p) => p.type === 'COUPON' && p.isActive).length;
    const totalRedemptions = promotions.reduce((acc, p) => acc + (p.usedCount || 0), 0);
    return { campaignsCount, couponsCount, totalRedemptions };
  }, [promotions]);

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
      {/* 1. Header with Blinkit-Style Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[28px] text-primary">
              local_offer
            </span>
            <h1 className="font-headline text-2xl sm:text-3xl font-extrabold text-on-surface tracking-tight">
              Discounts, Flash Deals &amp; Coupons
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-on-surface-variant mt-1">
            Create Blinkit-style category flash sales, custom badges, and checkout promo codes.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={() => handleOpenCreate('CAMPAIGN')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary hover:bg-primary-container text-on-primary font-bold text-xs sm:text-sm shadow-sm hover:shadow-md transition-all active:scale-[0.98] cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">bolt</span>
            <span>+ New Flash Campaign</span>
          </button>

          <button
            type="button"
            onClick={() => handleOpenCreate('COUPON')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-surface-container hover:bg-surface-container-high text-on-surface font-bold text-xs sm:text-sm border border-surface-container-high shadow-xs transition-all active:scale-[0.98] cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">confirmation_number</span>
            <span>+ New Promo Code</span>
          </button>
        </div>
      </div>

      {/* 2. Success & Error Alerts */}
      {successMsg && (
        <div className="p-3.5 bg-secondary-container/60 text-secondary border border-secondary-container rounded-xl flex items-center gap-2 text-xs sm:text-sm font-bold animate-in fade-in">
          <span className="material-symbols-outlined text-[20px]">check_circle</span>
          <span>{successMsg}</span>
        </div>
      )}
      {error && (
        <div className="p-3.5 bg-error-container/60 text-on-error-container border border-error/20 rounded-xl flex items-center gap-2 text-xs sm:text-sm font-bold animate-in fade-in">
          <span className="material-symbols-outlined text-[20px] text-error">error</span>
          <span>{error}</span>
        </div>
      )}

      {/* 3. Blinkit Analytics KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-surface-container-lowest p-5 rounded-2xl border border-surface-container shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-outline">
              Active Store Campaigns
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="font-headline text-2xl sm:text-3xl font-black text-primary">
                {stats.campaignsCount}
              </span>
              <span className="flex items-center gap-1 text-[11px] font-bold text-secondary bg-secondary-container/40 px-2 py-0.5 rounded-full">
                <span className="w-1.5 h-1.5 rounded-full bg-secondary animate-pulse" />
                Live on Storefront
              </span>
            </div>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-secondary-container/30 text-secondary flex items-center justify-center">
            <span className="material-symbols-outlined text-[26px]">bolt</span>
          </div>
        </div>

        <div className="bg-surface-container-lowest p-5 rounded-2xl border border-surface-container shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-outline">
              Active Promo Coupons
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="font-headline text-2xl sm:text-3xl font-black text-on-surface">
                {stats.couponsCount}
              </span>
              <span className="text-xs text-on-surface-variant font-medium">Codes Available</span>
            </div>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-primary-fixed/40 text-on-primary-fixed flex items-center justify-center">
            <span className="material-symbols-outlined text-[26px]">confirmation_number</span>
          </div>
        </div>

        <div className="bg-surface-container-lowest p-5 rounded-2xl border border-surface-container shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-outline">
              Total Offer Redemptions
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="font-headline text-2xl sm:text-3xl font-black text-secondary">
                {stats.totalRedemptions}
              </span>
              <span className="text-xs text-on-surface-variant font-medium">Orders Saved</span>
            </div>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-surface-container text-primary flex items-center justify-center">
            <span className="material-symbols-outlined text-[26px]">savings</span>
          </div>
        </div>
      </div>

      {/* 4. Controls: Tabs, Filters, and Search */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 bg-surface-container-lowest p-3 rounded-2xl border border-surface-container shadow-xs">
        {/* Type Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
          <button
            type="button"
            onClick={() => setActiveTab('ALL')}
            className={`px-3.5 py-1.5 rounded-xl font-bold text-xs sm:text-sm whitespace-nowrap transition-all cursor-pointer ${
              activeTab === 'ALL'
                ? 'bg-primary text-on-primary shadow-xs'
                : 'text-on-surface-variant hover:bg-surface-container'
            }`}
          >
            All Offers ({promotions.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('CAMPAIGN')}
            className={`px-3.5 py-1.5 rounded-xl font-bold text-xs sm:text-sm whitespace-nowrap transition-all cursor-pointer ${
              activeTab === 'CAMPAIGN'
                ? 'bg-primary text-on-primary shadow-xs'
                : 'text-on-surface-variant hover:bg-surface-container'
            }`}
          >
            ⚡ Flash Deals ({promotions.filter((p) => p.type === 'CAMPAIGN').length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('COUPON')}
            className={`px-3.5 py-1.5 rounded-xl font-bold text-xs sm:text-sm whitespace-nowrap transition-all cursor-pointer ${
              activeTab === 'COUPON'
                ? 'bg-primary text-on-primary shadow-xs'
                : 'text-on-surface-variant hover:bg-surface-container'
            }`}
          >
            🏷️ Promo Codes ({promotions.filter((p) => p.type === 'COUPON').length})
          </button>
        </div>

        {/* Right Search & Status Dropdown */}
        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 bg-surface-container-low rounded-xl text-xs font-semibold text-on-surface outline-none border border-surface-container cursor-pointer"
          >
            <option value="all">All Status</option>
            <option value="active">Active Now</option>
            <option value="scheduled">Scheduled</option>
            <option value="expired">Expired</option>
            <option value="paused">Paused</option>
          </select>

          <div className="relative flex-1 sm:w-56">
            <span className="material-symbols-outlined text-[18px] absolute left-2.5 top-1/2 -translate-y-1/2 text-outline">
              search
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search offer or code..."
              className="w-full pl-8 pr-3 py-1.5 bg-surface-container-low rounded-xl text-xs text-on-surface outline-none border border-surface-container focus:ring-1 focus:ring-primary"
            />
          </div>
        </div>
      </div>

      {/* 5. Promotion Cards Grid */}
      {isLoading ? (
        <div className="py-20 flex flex-col items-center justify-center text-on-surface-variant">
          <span className="material-symbols-outlined text-[36px] text-primary animate-spin mb-2">
            progress_activity
          </span>
          <p className="font-bold text-xs sm:text-sm">Loading promotions and campaigns...</p>
        </div>
      ) : promotions.length === 0 ? (
        <div className="bg-surface-container-lowest rounded-3xl p-12 text-center border border-surface-container shadow-xs">
          <div className="w-14 h-14 rounded-3xl bg-secondary-container/40 text-secondary flex items-center justify-center mx-auto mb-3">
            <span className="material-symbols-outlined text-[32px]">local_offer</span>
          </div>
          <h3 className="font-headline text-lg sm:text-xl font-bold text-on-surface">
            No promotions found
          </h3>
          <p className="text-xs sm:text-sm text-on-surface-variant max-w-md mx-auto mt-1 mb-5">
            Create your first promotional campaign to boost storefront sales with Blinkit-style flash deals!
          </p>
          <button
            type="button"
            onClick={() => handleOpenCreate('CAMPAIGN')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-on-primary font-bold text-xs sm:text-sm shadow-sm"
          >
            <span className="material-symbols-outlined text-[18px]">bolt</span>
            <span>Create First Campaign</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {promotions.map((promo) => {
            const isCoupon = promo.type === 'COUPON';
            const targetCat = promo.targetCategories?.[0]?.name;

            return (
              <div
                key={promo._id}
                className={`bg-surface-container-lowest rounded-2xl p-5 border transition-all flex flex-col justify-between shadow-xs hover:shadow-md ${
                  promo.isActive
                    ? 'border-surface-container hover:border-primary/40'
                    : 'border-surface-container opacity-70 bg-surface-container-low/40'
                }`}
              >
                <div className="space-y-3">
                  {/* Top Badge & Status Row */}
                  <div className="flex items-center justify-between gap-2">
                    {/* Blinkit Custom Badge Preview */}
                    <span
                      style={{ backgroundColor: promo.badgeColor || '#14532d' }}
                      className="text-white text-[11px] font-extrabold px-3 py-1 rounded-full shadow-2xs tracking-wide uppercase inline-flex items-center gap-1"
                    >
                      {promo.badgeText || (isCoupon ? '🏷️ PROMO' : '⚡ FLASH DEAL')}
                    </span>

                    {/* Active/Inactive Toggle */}
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={promo.isActive}
                        onChange={() => handleToggle(promo._id)}
                        className="sr-only peer"
                      />
                      <div className="w-9 h-5 bg-surface-container-high peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-secondary"></div>
                      <span className="ml-1.5 text-[11px] font-bold text-on-surface-variant">
                        {promo.isActive ? 'Active' : 'Paused'}
                      </span>
                    </label>
                  </div>

                  {/* Title & Description */}
                  <div>
                    <h3 className="font-headline font-bold text-base text-on-surface line-clamp-1">
                      {promo.title}
                    </h3>
                    {promo.description && (
                      <p className="text-xs text-on-surface-variant line-clamp-2 mt-0.5">
                        {promo.description}
                      </p>
                    )}
                  </div>

                  {/* Discount Value Display */}
                  <div className="flex items-center gap-2 p-2.5 rounded-xl bg-surface-container-low border border-surface-container">
                    <span className="material-symbols-outlined text-[22px] text-primary">
                      {isCoupon ? 'confirmation_number' : 'percent'}
                    </span>
                    <div className="flex-1">
                      <span className="font-headline font-black text-sm text-primary">
                        {promo.discountType === 'percentage'
                          ? `Flat ${promo.discountValue}% OFF`
                          : `Flat ₹${promo.discountValue} OFF`}
                      </span>
                      {promo.maxDiscountAmount && (
                        <span className="text-[11px] text-on-surface-variant block">
                          (Up to ₹{promo.maxDiscountAmount} max discount)
                        </span>
                      )}
                      {promo.minOrderValue ? (
                        <span className="text-[11px] text-outline block">
                          Min. Order: ₹{promo.minOrderValue}
                        </span>
                      ) : null}
                    </div>

                    {/* Code Chip for Coupons */}
                    {isCoupon && promo.code && (
                      <span className="bg-primary-fixed/70 text-on-primary-fixed font-mono font-extrabold text-xs px-2.5 py-1 rounded-lg border border-primary/20">
                        {promo.code}
                      </span>
                    )}
                  </div>

                  {/* Target Scope Tag */}
                  <div className="text-[11px] text-on-surface-variant space-y-1">
                    <div className="flex items-center gap-1">
                      <span className="material-symbols-outlined text-[14px] text-outline">
                        category
                      </span>
                      <span className="font-bold text-on-surface">Target:</span>
                      <span>
                        {promo.targetType === 'CATEGORY'
                          ? `Category: ${targetCat || 'Selected Category'}`
                          : promo.targetType === 'PRODUCT'
                          ? 'Specific SKUs'
                          : 'Storewide (All Catalog)'}
                      </span>
                    </div>

                    {promo.endDate && (
                      <div className="flex items-center gap-1 text-outline">
                        <span className="material-symbols-outlined text-[14px]">calendar_today</span>
                        <span>
                          Valid until {new Date(promo.endDate).toLocaleDateString()}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Bottom Row Actions */}
                <div className="mt-4 pt-3 border-t border-surface-container flex items-center justify-between text-xs">
                  <span className="text-[11px] font-semibold text-secondary flex items-center gap-1">
                    <span className="material-symbols-outlined text-[14px]">check_circle</span>
                    <span>{promo.usedCount || 0} times used</span>
                  </span>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleOpenEdit(promo)}
                      className="p-1.5 text-on-surface-variant hover:text-primary hover:bg-surface-container rounded-lg transition-colors cursor-pointer"
                      title="Edit offer"
                    >
                      <span className="material-symbols-outlined text-[18px]">edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(promo._id, promo.title)}
                      className="p-1.5 text-on-surface-variant hover:text-error hover:bg-error-container/40 rounded-lg transition-colors cursor-pointer"
                      title="Delete offer"
                    >
                      <span className="material-symbols-outlined text-[18px]">delete</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 6. Blinkit Offer Creator / Editor Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-surface-container-lowest rounded-3xl max-w-xl w-full p-6 sm:p-7 shadow-xl border border-surface-container animate-in fade-in zoom-in-95 my-8">
            <div className="flex items-center justify-between pb-3 border-b border-surface-container">
              <div>
                <h2 className="font-headline text-lg sm:text-xl font-bold text-on-surface">
                  {editingPromotion ? 'Edit Promotion Deal' : 'Create New Promotion / Discount'}
                </h2>
                <p className="text-xs text-on-surface-variant">
                  Configure real-time Blinkit-style discounts on your store catalog.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="w-8 h-8 rounded-full bg-surface-container text-on-surface-variant hover:text-on-surface flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>

            <form onSubmit={handleSubmitForm} className="space-y-4 pt-4 text-xs sm:text-sm">
              {/* Type Switcher */}
              <div className="flex p-1 bg-surface-container-low rounded-xl border border-surface-container">
                <button
                  type="button"
                  onClick={() => setFormType('CAMPAIGN')}
                  className={`flex-1 py-2 rounded-lg font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    formType === 'CAMPAIGN'
                      ? 'bg-primary text-on-primary shadow-xs'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  <span className="material-symbols-outlined text-[16px]">bolt</span>
                  <span>Storefront Campaign (Auto-Applied)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFormType('COUPON')}
                  className={`flex-1 py-2 rounded-lg font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    formType === 'COUPON'
                      ? 'bg-primary text-on-primary shadow-xs'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  <span className="material-symbols-outlined text-[16px]">confirmation_number</span>
                  <span>Checkout Coupon Code</span>
                </button>
              </div>

              {/* Title & Description */}
              <div className="space-y-1">
                <label className="font-bold text-on-surface">Offer Campaign Title *</label>
                <input
                  type="text"
                  required
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="e.g. Morning Dairy Flash Deal, 20% OFF Veggies"
                  className="w-full px-3.5 py-2 rounded-xl bg-surface-container-low border border-surface-container outline-none focus:ring-2 focus:ring-primary text-on-surface font-medium"
                />
              </div>

              {/* If Coupon: Promo Code Input */}
              {formType === 'COUPON' && (
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="font-bold text-on-surface">Coupon Code *</label>
                    <button
                      type="button"
                      onClick={() =>
                        setFormCode(`BHOMJI${Math.floor(10 + Math.random() * 90)}`)
                      }
                      className="text-secondary font-bold text-xs hover:underline cursor-pointer"
                    >
                      Generate Code
                    </button>
                  </div>
                  <input
                    type="text"
                    required
                    value={formCode}
                    onChange={(e) => setFormCode(e.target.value.toUpperCase())}
                    placeholder="e.g. FRESH20, WELCOME50"
                    className="w-full px-3.5 py-2 rounded-xl bg-surface-container-low border border-surface-container outline-none focus:ring-2 focus:ring-primary text-on-surface font-mono font-bold uppercase tracking-wider"
                  />
                </div>
              )}

              {/* Custom Blinkit Badge Selector (for Campaigns and Badges) */}
              <div className="space-y-1.5">
                <label className="font-bold text-on-surface">
                  Promotional Custom Badge (Displayed on Product Cards)
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {BADGE_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setFormBadgeText(preset)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        formBadgeText === preset
                          ? 'bg-secondary text-on-secondary shadow-xs'
                          : 'bg-surface-container text-on-surface-variant hover:bg-surface-container-high'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={formBadgeText}
                  onChange={(e) => setFormBadgeText(e.target.value)}
                  placeholder="Or type custom badge..."
                  className="w-full px-3.5 py-2 rounded-xl bg-surface-container-low border border-surface-container outline-none focus:ring-2 focus:ring-primary text-on-surface font-medium"
                />
              </div>

              {/* Target Scope (Category vs All) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-on-surface">Target Scope</label>
                  <select
                    value={formTargetType}
                    onChange={(e: any) => setFormTargetType(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-surface-container outline-none focus:ring-2 focus:ring-primary font-medium"
                  >
                    <option value="CATEGORY">Target Specific Category</option>
                    <option value="PRODUCT">Target Specific Product SKU</option>
                    <option value="ALL">Storewide (All Categories &amp; SKUs)</option>
                  </select>
                </div>

                {formTargetType === 'CATEGORY' && (
                  <div className="space-y-1">
                    <label className="font-bold text-on-surface">Select Category</label>
                    <select
                      value={formSelectedCategories[0] || ''}
                      onChange={(e) => setFormSelectedCategories([e.target.value])}
                      className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-surface-container outline-none focus:ring-2 focus:ring-primary font-medium"
                    >
                      {categories.map((c) => (
                        <option key={c._id} value={c._id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {formTargetType === 'PRODUCT' && (
                  <div className="space-y-1">
                    <label className="font-bold text-on-surface">Select Product</label>
                    <select
                      value={formSelectedProducts[0] || ''}
                      onChange={(e) => setFormSelectedProducts([e.target.value])}
                      className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-surface-container outline-none focus:ring-2 focus:ring-primary font-medium"
                    >
                      {products.map((p) => (
                        <option key={p._id} value={p._id}>
                          {p.name} ({p.unit} - ₹{p.sellingPrice})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {/* Discount Mechanics: Type & Value */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-on-surface">Discount Type</label>
                  <select
                    value={formDiscountType}
                    onChange={(e: any) => setFormDiscountType(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-surface-container outline-none focus:ring-2 focus:ring-primary font-medium"
                  >
                    <option value="percentage">Percentage (%)</option>
                    <option value="flat">Flat Amount (₹)</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-on-surface">
                    Discount Value {formDiscountType === 'percentage' ? '(%)' : '(₹)'} *
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={formDiscountValue}
                    onChange={(e) => setFormDiscountValue(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl bg-surface-container-low border border-surface-container outline-none focus:ring-2 focus:ring-primary font-bold text-primary"
                  />
                </div>

                {formDiscountType === 'percentage' && (
                  <div className="space-y-1 col-span-2 sm:col-span-1">
                    <label className="font-bold text-on-surface">Max Discount (₹)</label>
                    <input
                      type="number"
                      min="0"
                      value={formMaxDiscount}
                      onChange={(e) => setFormMaxDiscount(e.target.value)}
                      placeholder="Optional cap"
                      className="w-full px-3.5 py-2 rounded-xl bg-surface-container-low border border-surface-container outline-none focus:ring-2 focus:ring-primary font-medium"
                    />
                  </div>
                )}
              </div>

              {/* Validity Dates */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-on-surface">Start Date</label>
                  <input
                    type="date"
                    value={formStartDate}
                    onChange={(e) => setFormStartDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-surface-container outline-none text-xs font-medium"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-on-surface">End Date</label>
                  <input
                    type="date"
                    value={formEndDate}
                    onChange={(e) => setFormEndDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-surface-container outline-none text-xs font-medium"
                  />
                </div>
              </div>

              {/* Modal Action Buttons */}
              <div className="pt-3 border-t border-surface-container flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-on-surface-variant hover:bg-surface-container font-bold text-xs sm:text-sm cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-6 py-2.5 rounded-xl bg-primary hover:bg-primary-container text-on-primary font-bold text-xs sm:text-sm shadow-md transition-all active:scale-[0.98] cursor-pointer disabled:opacity-70 flex items-center gap-1.5"
                >
                  {isSaving ? (
                    <>
                      <span className="material-symbols-outlined text-[16px] animate-spin">
                        progress_activity
                      </span>
                      <span>Saving...</span>
                    </>
                  ) : (
                    <span>{editingPromotion ? 'Update Offer' : 'Launch Offer Now'}</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
