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
import { Pagination } from '../components/common/Pagination';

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

  // Pagination states
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(9);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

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
  const [formTargetType, setFormTargetType] = useState<'CATEGORY' | 'PRODUCT' | 'ALL'>('ALL');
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
  const loadData = async (
    targetPage = page,
    targetLimit = limit,
    tab = activeTab,
    status = statusFilter,
    query = searchQuery
  ) => {
    setIsLoading(true);
    setError(null);
    try {
      const [promoRes, catRes, prodRes] = await Promise.allSettled([
        apiGetPromotions({
          type: tab !== 'ALL' ? tab : undefined,
          status: status !== 'all' ? status : undefined,
          search: query.trim() || undefined,
          page: targetPage,
          limit: targetLimit,
        }),
        categories.length > 0 ? Promise.resolve({ success: true, categories }) : apiGetAdminCategories({ limit: 100 }),
        products.length > 0 ? Promise.resolve({ success: true, products }) : apiGetAdminProducts({ limit: 100 }),
      ]);

      if (promoRes.status === 'fulfilled' && promoRes.value.success) {
        setPromotions(promoRes.value.promotions || []);
        if (promoRes.value.pagination) {
          setTotalPages(promoRes.value.pagination.pages);
          setTotalCount(promoRes.value.pagination.total);
          setPage(promoRes.value.pagination.page);
        } else {
          setTotalPages(1);
          setTotalCount(promoRes.value.promotions?.length || 0);
        }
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
    setPage(1);
    loadData(1, limit, activeTab, statusFilter, searchQuery);
  }, [activeTab, statusFilter, searchQuery]);

  const handlePageChange = (newPage: number) => {
    setPage(newPage);
    loadData(newPage, limit, activeTab, statusFilter, searchQuery);
  };

  const handleLimitChange = (newLimit: number) => {
    setLimit(newLimit);
    setPage(1);
    loadData(1, newLimit, activeTab, statusFilter, searchQuery);
  };

  // Open modal for Create
  const handleOpenCreate = (type: 'CAMPAIGN' | 'COUPON' = 'CAMPAIGN') => {
    setEditingPromotion(null);
    setFormType(type);
    setFormTitle('');
    setFormDescription('');
    setFormCode(type === 'COUPON' ? `SAVE${Math.floor(10 + Math.random() * 90)}` : '');
    setFormDiscountType('percentage');
    setFormDiscountValue(15);
    setFormMaxDiscount('');
    setFormMinOrder(type === 'COUPON' ? 299 : '');
    setFormTargetType(type === 'COUPON' ? 'ALL' : 'CATEGORY');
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
    setFormBadgeText(promo.badgeText || (promo.type === 'COUPON' ? '🏷️ DISCOUNT' : '⚡ FLASH DEAL'));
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
      setTimeout(() => setError(null), 3000);
    }
  };

  // Save Modal Form
  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) {
      alert('Please provide an offer title');
      return;
    }
    if (formType === 'COUPON' && !formCode.trim()) {
      alert('Please provide a coupon promo code');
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
        badgeText: formBadgeText.trim() || (formType === 'COUPON' ? '🏷️ DISCOUNT' : '⚡ FLASH DEAL'),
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
    <div className="flex flex-col w-full gap-4 sm:gap-5">
      {/* 1. Header with Stitch UI Style & Blinkit Actions */}
      <header className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 bg-surface-container-lowest p-3.5 sm:p-4 rounded-xl shadow-2xs border border-outline-variant/20">
        <div className="flex flex-col min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="inline-flex items-center justify-center w-1.5 h-1.5 rounded-full bg-secondary animate-pulse" />
            <span className="text-[10px] text-secondary uppercase tracking-widest font-semibold">
              Bhomji Mart • Promotion &amp; Pricing Engine
            </span>
          </div>
          <div className="flex items-center gap-2 mt-0.5">
            <h1 className="text-lg sm:text-xl font-bold text-primary tracking-tight">
              Discounts, Deals &amp; Coupons
            </h1>
            <span className="bg-primary-fixed text-on-primary-fixed px-2 py-0.5 rounded-full text-[10px] font-semibold">
              Blinkit Engine
            </span>
          </div>
          <p className="text-xs text-on-surface-variant max-w-2xl mt-0.5">
            Create automatic category flash deals with storefront badges, or configure checkout promo code vouchers with minimum cart thresholds.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap pt-1 xl:pt-0">
          <button
            type="button"
            onClick={() => handleOpenCreate('CAMPAIGN')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary hover:bg-primary-container text-on-primary text-xs font-bold transition-all shadow-xs cursor-pointer active:scale-95"
          >
            <span className="material-symbols-outlined text-[16px]">bolt</span>
            <span>+ New Flash Campaign</span>
          </button>

          <button
            type="button"
            onClick={() => handleOpenCreate('COUPON')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface text-xs font-semibold transition-colors shadow-2xs cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">confirmation_number</span>
            <span>+ New Promo Code</span>
          </button>
        </div>
      </header>

      {/* 2. Success & Error Feedback Banners */}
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

      {/* 3. Blinkit Analytics KPI Strip (Matches Dashboard & Products) */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {/* Card 1: Active Store Campaigns */}
        <div className="flex flex-col justify-between bg-surface-container-lowest p-3 sm:p-3.5 rounded-xl shadow-2xs border border-outline-variant/20 group hover:shadow-xs transition-shadow">
          <div className="flex items-start justify-between">
            <div className="flex flex-col">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-on-surface-variant">
                Active Store Campaigns
              </span>
              <div className="flex items-baseline gap-2 mt-0.5">
                <span className="text-base sm:text-lg font-bold text-on-surface tracking-tight">
                  {stats.campaignsCount}
                </span>
                <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded-full bg-secondary-container text-on-secondary-container text-[10px] font-bold">
                  <span className="w-1 h-1 rounded-full bg-secondary animate-pulse" />
                  Live on Store
                </span>
              </div>
            </div>
            <div className="w-8 h-8 rounded-lg bg-secondary-container/30 flex items-center justify-center text-secondary">
              <span className="material-symbols-outlined text-[18px]">bolt</span>
            </div>
          </div>
          <div className="flex items-center gap-1.5 mt-2 pt-2 border-t border-outline-variant/15 text-[11px] text-on-surface-variant">
            Auto-applied flash deals &amp; catalog badges
          </div>
        </div>

        {/* Card 2: Active Promo Coupons */}
        <div className="flex flex-col justify-between bg-surface-container-lowest p-3 sm:p-3.5 rounded-xl shadow-2xs border border-outline-variant/20 group hover:shadow-xs transition-shadow">
          <div className="flex items-start justify-between">
            <div className="flex flex-col">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-on-surface-variant">
                Active Promo Coupons
              </span>
              <div className="flex items-baseline gap-2 mt-0.5">
                <span className="text-base sm:text-lg font-bold text-on-surface tracking-tight">
                  {stats.couponsCount}
                </span>
                <span className="text-[11px] text-on-surface-variant font-medium">Codes Available</span>
              </div>
            </div>
            <div className="w-8 h-8 rounded-lg bg-primary-fixed/40 flex items-center justify-center text-primary">
              <span className="material-symbols-outlined text-[18px]">confirmation_number</span>
            </div>
          </div>
          <div className="flex items-center gap-1.5 mt-2 pt-2 border-t border-outline-variant/15 text-[11px] text-on-surface-variant">
            Redeemable voucher codes at checkout
          </div>
        </div>

        {/* Card 3: Total Offer Redemptions */}
        <div className="flex flex-col justify-between bg-surface-container-lowest p-3 sm:p-3.5 rounded-xl shadow-2xs border border-outline-variant/20 group hover:shadow-xs transition-shadow">
          <div className="flex items-start justify-between">
            <div className="flex flex-col">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-on-surface-variant">
                Total Offer Redemptions
              </span>
              <div className="flex items-baseline gap-2 mt-0.5">
                <span className="text-base sm:text-lg font-bold text-secondary tracking-tight">
                  {stats.totalRedemptions}
                </span>
                <span className="text-[11px] text-on-surface-variant font-medium">Orders Saved</span>
              </div>
            </div>
            <div className="w-8 h-8 rounded-lg bg-surface-container flex items-center justify-center text-primary">
              <span className="material-symbols-outlined text-[18px]">savings</span>
            </div>
          </div>
          <div className="flex items-center gap-1.5 mt-2 pt-2 border-t border-outline-variant/15 text-[11px] text-on-surface-variant">
            Cumulative verified customer savings
          </div>
        </div>
      </section>

      {/* 4. Controls: Tabs, Status Filter, and Search */}
      <section className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 bg-surface-container-lowest p-2.5 rounded-xl border border-outline-variant/20 shadow-2xs">
        {/* Type Filter Tabs */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0">
          <button
            type="button"
            onClick={() => setActiveTab('ALL')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              activeTab === 'ALL'
                ? 'bg-primary text-on-primary shadow-xs font-bold'
                : 'text-on-surface-variant hover:bg-surface-container'
            }`}
          >
            All Offers ({promotions.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('CAMPAIGN')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              activeTab === 'CAMPAIGN'
                ? 'bg-primary text-on-primary shadow-xs font-bold'
                : 'text-on-surface-variant hover:bg-surface-container'
            }`}
          >
            ⚡ Flash Deals ({promotions.filter((p) => p.type === 'CAMPAIGN').length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('COUPON')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              activeTab === 'COUPON'
                ? 'bg-primary text-on-primary shadow-xs font-bold'
                : 'text-on-surface-variant hover:bg-surface-container'
            }`}
          >
            🏷️ Promo Codes ({promotions.filter((p) => p.type === 'COUPON').length})
          </button>
        </div>

        {/* Right Search & Status Filter */}
        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-2.5 py-1.5 bg-surface-container-low rounded-lg text-xs font-medium text-on-surface outline-none border border-outline-variant/20 cursor-pointer"
          >
            <option value="all">All Status</option>
            <option value="active">Active Now</option>
            <option value="scheduled">Scheduled</option>
            <option value="expired">Expired</option>
            <option value="paused">Paused</option>
          </select>

          <div className="relative flex-1 sm:w-52">
            <span className="material-symbols-outlined text-[16px] absolute left-2.5 top-1/2 -translate-y-1/2 text-outline">
              search
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search offer or code..."
              className="w-full pl-8 pr-2.5 py-1.5 bg-surface-container-low rounded-lg text-xs text-on-surface outline-none border border-outline-variant/20 focus:ring-1 focus:ring-primary font-medium"
            />
          </div>
        </div>
      </section>

      {/* 5. Promotion Cards Grid */}
      {isLoading ? (
        <div className="py-16 flex flex-col items-center justify-center text-on-surface-variant">
          <span className="material-symbols-outlined text-[32px] text-primary animate-spin mb-2">
            progress_activity
          </span>
          <p className="font-semibold text-xs text-on-surface-variant">Loading promotions and campaigns...</p>
        </div>
      ) : promotions.length === 0 ? (
        <div className="bg-surface-container-lowest rounded-xl p-8 sm:p-12 text-center border border-outline-variant/20 shadow-2xs">
          <div className="w-12 h-12 rounded-xl bg-secondary-container/30 text-secondary flex items-center justify-center mx-auto mb-3">
            <span className="material-symbols-outlined text-[26px]">local_offer</span>
          </div>
          <h3 className="text-base font-bold text-on-surface">No promotions found</h3>
          <p className="text-xs text-on-surface-variant max-w-sm mx-auto mt-1 mb-4">
            Create your first promotional campaign to boost storefront sales with Blinkit-style flash deals!
          </p>
          <button
            type="button"
            onClick={() => handleOpenCreate('CAMPAIGN')}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-primary hover:bg-primary-container text-on-primary font-bold text-xs shadow-xs cursor-pointer active:scale-95 transition-all"
          >
            <span className="material-symbols-outlined text-[16px]">bolt</span>
            <span>Create First Campaign</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {promotions.map((promo) => {
            const isCoupon = promo.type === 'COUPON';

            // Determine friendly target scope text
            let targetLabel = 'Storewide (All Catalog)';
            if (isCoupon && (!promo.targetCategories || promo.targetCategories.length === 0) && promo.targetType !== 'PRODUCT') {
              targetLabel = 'Entire Order (Cart Subtotal)';
            } else if (promo.targetType === 'CATEGORY') {
              if (promo.targetCategories && promo.targetCategories.length > 0) {
                targetLabel = `Category: ${promo.targetCategories.map((c) => c.name).join(', ')}`;
              } else {
                targetLabel = 'Category (All Pantry)';
              }
            } else if (promo.targetType === 'PRODUCT') {
              if (promo.targetProducts && promo.targetProducts.length > 0) {
                targetLabel = `SKU: ${promo.targetProducts.map((p) => p.name).join(', ')}`;
              } else {
                targetLabel = 'Selected SKUs';
              }
            }

            return (
              <div
                key={promo._id}
                className={`bg-surface-container-lowest rounded-xl p-3.5 sm:p-4 border transition-all flex flex-col justify-between shadow-2xs hover:shadow-xs ${
                  promo.isActive
                    ? 'border-outline-variant/20 hover:border-primary/40'
                    : 'border-outline-variant/15 opacity-75 bg-surface-container-low/40'
                }`}
              >
                <div className="space-y-2.5">
                  {/* Top Badge & Status Toggle Row */}
                  <div className="flex items-center justify-between gap-2">
                    {/* Blinkit Custom Badge Chip */}
                    <span
                      style={{ backgroundColor: promo.badgeColor || '#14532d' }}
                      className="text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-2xs tracking-tight uppercase inline-flex items-center gap-1 truncate max-w-[65%]"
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
                      <div className="w-8 h-4 bg-surface-container-high peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-secondary"></div>
                      <span className="ml-1.5 text-[10px] font-semibold text-on-surface-variant">
                        {promo.endDate && new Date(promo.endDate) < new Date()
                          ? 'Expired'
                          : promo.isActive
                          ? 'Active'
                          : 'Paused'}
                      </span>
                    </label>
                  </div>

                  {/* Title & Description */}
                  <div>
                    <h3 className="text-xs sm:text-sm font-bold text-on-surface line-clamp-1">
                      {promo.title}
                    </h3>
                    {promo.description && (
                      <p className="text-[11px] text-on-surface-variant line-clamp-2 mt-0.5 leading-snug">
                        {promo.description}
                      </p>
                    )}
                  </div>

                  {/* Discount Strip (Blinkit Style) */}
                  <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-surface-container-low border border-outline-variant/15">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-7 h-7 rounded-md bg-primary-container/20 flex items-center justify-center text-primary shrink-0">
                        <span className="material-symbols-outlined text-[16px]">
                          {isCoupon ? 'confirmation_number' : 'percent'}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <span className="text-xs sm:text-sm font-bold text-primary block leading-none truncate">
                          {promo.discountType === 'percentage'
                            ? `Flat ${promo.discountValue}% OFF`
                            : `Flat ₹${promo.discountValue} OFF`}
                        </span>
                        <div className="flex items-center gap-1.5 mt-1 flex-wrap text-[10px] text-on-surface-variant">
                          {promo.maxDiscountAmount && (
                            <span className="font-medium text-secondary">
                              Up to ₹{promo.maxDiscountAmount} max
                            </span>
                          )}
                          {promo.minOrderValue ? (
                            <span className="text-outline">
                              • Min. Order: ₹{promo.minOrderValue}
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </div>

                    {/* Code Chip for Coupons */}
                    {isCoupon && promo.code && (
                      <span className="bg-primary-fixed text-on-primary-fixed font-mono font-bold text-xs px-2 py-0.5 rounded border border-primary/20 shrink-0">
                        {promo.code}
                      </span>
                    )}
                  </div>

                  {/* Scope & Metadata Details */}
                  <div className="text-[11px] text-on-surface-variant space-y-1 pt-0.5">
                    <div className="flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-[13px] text-outline shrink-0">
                        tune
                      </span>
                      <span className="font-semibold text-on-surface shrink-0">Target:</span>
                      <span className="truncate">{targetLabel}</span>
                    </div>

                    {promo.endDate && (
                      <div className="flex items-center gap-1.5 text-outline">
                        <span className="material-symbols-outlined text-[13px] shrink-0">
                          calendar_today
                        </span>
                        <span>
                          Valid until {new Date(promo.endDate).toLocaleDateString()}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Bottom Row: Redemptions & Actions */}
                <div className="mt-3 pt-2.5 border-t border-outline-variant/15 flex items-center justify-between text-xs">
                  <span className="text-[10px] font-semibold text-secondary flex items-center gap-1">
                    <span className="material-symbols-outlined text-[13px]">check_circle</span>
                    <span>
                      {promo.usedCount || 0}
                      {promo.usageLimit ? ` / ${promo.usageLimit}` : ''} used
                    </span>
                  </span>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleOpenEdit(promo)}
                      className="w-7 h-7 flex items-center justify-center rounded-lg text-on-surface-variant hover:text-primary hover:bg-surface-container transition-colors cursor-pointer"
                      title="Edit offer"
                    >
                      <span className="material-symbols-outlined text-[16px]">edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(promo._id, promo.title)}
                      className="w-7 h-7 flex items-center justify-center rounded-lg text-on-surface-variant hover:text-error hover:bg-error-container/30 transition-colors cursor-pointer"
                      title="Delete offer"
                    >
                      <span className="material-symbols-outlined text-[16px]">delete</span>
                    </button>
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
        pageSizeOptions={[6, 9, 18, 36]}
      />

      {/* 6. Blinkit Offer Creator / Editor Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-surface-container-lowest rounded-xl max-w-xl w-full p-4 sm:p-5 shadow-xl border border-outline-variant/20 animate-in fade-in zoom-in-95 my-6">
            <div className="flex items-center justify-between pb-2.5 border-b border-outline-variant/15">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-primary tracking-tight">
                  {editingPromotion ? 'Edit Promotion Deal' : 'Create Promotion / Discount'}
                </h2>
                <p className="text-xs text-on-surface-variant">
                  Configure real-time Blinkit-style discounts on your store catalog or checkout vouchers.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="w-7 h-7 rounded-lg bg-surface-container text-on-surface-variant hover:text-on-surface flex items-center justify-center cursor-pointer transition-colors"
              >
                <span className="material-symbols-outlined text-[16px]">close</span>
              </button>
            </div>

            <form onSubmit={handleSubmitForm} className="space-y-3.5 pt-3 text-xs">
              {/* Type Switcher */}
              <div className="flex p-0.5 bg-surface-container-low rounded-lg border border-outline-variant/20">
                <button
                  type="button"
                  onClick={() => {
                    setFormType('CAMPAIGN');
                    if (formTargetType === 'ALL') setFormTargetType('CATEGORY');
                  }}
                  className={`flex-1 py-1.5 rounded-md font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    formType === 'CAMPAIGN'
                      ? 'bg-primary text-on-primary shadow-xs'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  <span className="material-symbols-outlined text-[15px]">bolt</span>
                  <span>Storefront Campaign (Auto-Applied)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFormType('COUPON');
                    if (!formCode) setFormCode(`SAVE${Math.floor(10 + Math.random() * 90)}`);
                    if (!formMinOrder) setFormMinOrder(299);
                  }}
                  className={`flex-1 py-1.5 rounded-md font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    formType === 'COUPON'
                      ? 'bg-primary text-on-primary shadow-xs'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  <span className="material-symbols-outlined text-[15px]">confirmation_number</span>
                  <span>Checkout Promo Code</span>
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
                  placeholder="e.g. Weekend Kitchen Staples Special, Morning Dairy 20% OFF"
                  className="w-full px-3 py-1.5 rounded-lg bg-surface-container-low border border-outline-variant/20 outline-none focus:ring-1 focus:ring-primary text-on-surface font-medium text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-on-surface">Offer Description (Marketing Text)</label>
                <input
                  type="text"
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="e.g. Flat ₹50 instant discount on grocery basket of ₹399 or more."
                  className="w-full px-3 py-1.5 rounded-lg bg-surface-container-low border border-outline-variant/20 outline-none focus:ring-1 focus:ring-primary text-on-surface font-medium text-xs"
                />
              </div>

              {/* If Coupon: Promo Code Input with Auto-Generate */}
              {formType === 'COUPON' && (
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="font-bold text-on-surface">Coupon Promo Code *</label>
                    <button
                      type="button"
                      onClick={() =>
                        setFormCode(`BHOMJI${Math.floor(10 + Math.random() * 90)}`)
                      }
                      className="text-secondary font-bold text-[11px] hover:underline cursor-pointer"
                    >
                      + Generate Code
                    </button>
                  </div>
                  <input
                    type="text"
                    required
                    value={formCode}
                    onChange={(e) => setFormCode(e.target.value.toUpperCase())}
                    placeholder="e.g. FRESH20, WELCOME50, BHOMJI10"
                    className="w-full px-3 py-1.5 rounded-lg bg-surface-container-low border border-outline-variant/20 outline-none focus:ring-1 focus:ring-primary text-on-surface font-mono font-bold uppercase tracking-wider text-xs"
                  />
                </div>
              )}

              {/* Promotional Card Badge Selector */}
              <div className="space-y-1.5">
                <label className="font-bold text-on-surface">
                  Promotional Card Badge (Displayed on Storefront Cards)
                </label>
                <div className="flex flex-wrap gap-1">
                  {BADGE_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setFormBadgeText(preset)}
                      className={`px-2 py-0.5 rounded-md text-[10px] sm:text-xs font-semibold transition-all cursor-pointer ${
                        formBadgeText === preset
                          ? 'bg-secondary text-on-secondary shadow-xs font-bold'
                          : 'bg-surface-container text-on-surface-variant hover:bg-surface-container-high'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={formBadgeText}
                    onChange={(e) => setFormBadgeText(e.target.value)}
                    placeholder="Or type custom badge..."
                    className="flex-1 px-3 py-1.5 rounded-lg bg-surface-container-low border border-outline-variant/20 outline-none focus:ring-1 focus:ring-primary text-on-surface font-medium text-xs"
                  />
                  <div className="flex items-center gap-1.5 shrink-0">
                    <input
                      type="color"
                      value={formBadgeColor}
                      onChange={(e) => setFormBadgeColor(e.target.value)}
                      className="w-7 h-7 rounded-lg border border-outline-variant/20 cursor-pointer p-0.5 bg-surface-container-low"
                      title="Badge Background Color"
                    />
                    <span className="text-[10px] text-outline font-mono">{formBadgeColor}</span>
                  </div>
                </div>
              </div>

              {/* Target Scope */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label className="font-bold text-on-surface">Target Scope</label>
                  <select
                    value={formTargetType}
                    onChange={(e: any) => setFormTargetType(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-surface-container-low border border-outline-variant/20 outline-none focus:ring-1 focus:ring-primary font-medium text-xs"
                  >
                    <option value="ALL">Storewide (All Categories / Entire Cart)</option>
                    <option value="CATEGORY">Target Specific Category</option>
                    <option value="PRODUCT">Target Specific Product SKU</option>
                  </select>
                </div>

                {formTargetType === 'CATEGORY' && (
                  <div className="space-y-1">
                    <label className="font-bold text-on-surface">Select Category</label>
                    <select
                      value={formSelectedCategories[0] || ''}
                      onChange={(e) => setFormSelectedCategories([e.target.value])}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-surface-container-low border border-outline-variant/20 outline-none focus:ring-1 focus:ring-primary font-medium text-xs"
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
                      className="w-full px-2.5 py-1.5 rounded-lg bg-surface-container-low border border-outline-variant/20 outline-none focus:ring-1 focus:ring-primary font-medium text-xs"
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

              {/* Discount Mechanics: Type, Value, Max Cap */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                <div className="space-y-1">
                  <label className="font-bold text-on-surface">Discount Type</label>
                  <select
                    value={formDiscountType}
                    onChange={(e: any) => setFormDiscountType(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-surface-container-low border border-outline-variant/20 outline-none focus:ring-1 focus:ring-primary font-medium text-xs"
                  >
                    <option value="percentage">Percentage (%)</option>
                    <option value="flat">Flat Amount (₹)</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-on-surface">
                    Discount {formDiscountType === 'percentage' ? '(%)' : '(₹)'} *
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={formDiscountValue}
                    onChange={(e) => setFormDiscountValue(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-surface-container-low border border-outline-variant/20 outline-none focus:ring-1 focus:ring-primary font-bold text-primary text-xs"
                  />
                </div>

                {formDiscountType === 'percentage' && (
                  <div className="space-y-1 col-span-2 sm:col-span-1">
                    <label className="font-bold text-on-surface">Max Discount Cap (₹)</label>
                    <input
                      type="number"
                      min="0"
                      value={formMaxDiscount}
                      onChange={(e) => setFormMaxDiscount(e.target.value)}
                      placeholder="e.g. 100"
                      className="w-full px-2.5 py-1.5 rounded-lg bg-surface-container-low border border-outline-variant/20 outline-none focus:ring-1 focus:ring-primary font-medium text-xs"
                    />
                  </div>
                )}
              </div>

              {/* Blinkit Requirements: Minimum Order Value & Usage Limit */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label className="font-bold text-on-surface">
                    Minimum Order Value (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formMinOrder}
                    onChange={(e) => setFormMinOrder(e.target.value)}
                    placeholder="e.g. 199 or 299"
                    className="w-full px-2.5 py-1.5 rounded-lg bg-surface-container-low border border-outline-variant/20 outline-none focus:ring-1 focus:ring-primary font-medium text-xs"
                  />
                  <span className="text-[10px] text-outline block">
                    Customer must add this cart value to qualify
                  </span>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-on-surface">
                    Usage Limit (Max Orders)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={formUsageLimit}
                    onChange={(e) => setFormUsageLimit(e.target.value)}
                    placeholder="e.g. 500 (Optional)"
                    className="w-full px-2.5 py-1.5 rounded-lg bg-surface-container-low border border-outline-variant/20 outline-none focus:ring-1 focus:ring-primary font-medium text-xs"
                  />
                  <span className="text-[10px] text-outline block">
                    Total times this offer can be claimed storewide
                  </span>
                </div>
              </div>

              {/* Validity Dates */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label className="font-bold text-on-surface">Start Date</label>
                  <input
                    type="date"
                    value={formStartDate}
                    onChange={(e) => setFormStartDate(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-surface-container-low border border-outline-variant/20 outline-none text-xs font-medium"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-on-surface">End Date</label>
                  <input
                    type="date"
                    value={formEndDate}
                    onChange={(e) => setFormEndDate(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-surface-container-low border border-outline-variant/20 outline-none text-xs font-medium"
                  />
                </div>
              </div>

              {/* Modal Action Buttons */}
              <div className="pt-2.5 border-t border-outline-variant/15 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-3 py-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container font-semibold text-xs cursor-pointer transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-4 py-1.5 rounded-lg bg-primary hover:bg-primary-container text-on-primary font-bold text-xs shadow-xs transition-all active:scale-[0.98] cursor-pointer disabled:opacity-70 flex items-center gap-1.5"
                >
                  {isSaving ? (
                    <>
                      <span className="material-symbols-outlined text-[15px] animate-spin">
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
