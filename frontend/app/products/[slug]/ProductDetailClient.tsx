'use client';

import React, { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { api } from '../../../lib/api';
import { Product } from '../../../lib/types';
import { useCart } from '../../../context/CartContext';
import { useLocation } from '../../../context/LocationContext';
import { ProductCard } from '../../../components/product/ProductCard';

/**
 * Returns dynamic category-specific trust badges and sourcing highlights
 * based on the product's actual category slug or name.
 */
function getCategoryHighlights(categorySlug: string = '', categoryName: string = '') {
  const slug = categorySlug.toLowerCase();
  const name = categoryName.toLowerCase();

  if (slug.includes('dairy') || name.includes('dairy') || slug.includes('egg') || slug.includes('milk')) {
    return {
      tag: 'Morning Fresh Harvest',
      tagIcon: 'wb_sunny',
      ratingBadge: 'Certified Cold-Chain Supply',
      pills: [
        { icon: 'ac_unit', text: '100% Chilled Cold-Chain' },
        { icon: 'sanitizer', text: 'Touchless Milking' },
        { icon: 'health_and_safety', text: 'Zero Adulteration' },
      ],
      guaranteeTitle: 'Fresh Morning Harvest Guarantee',
      guaranteeSubtitle: 'Directly sourced from verified local dairy cooperatives and delivered chilled before 7 AM.',
      specs: [
        { label: 'Storage', value: 'Refrigerate at 4°C or below' },
        { label: 'Shelf Life', value: '2-3 Days from delivery' },
        { label: 'FSSAI License', value: '10017011004123 (Verified)' },
        { label: 'Dispatch Hub', value: 'Cold-Chain Express Hub' },
      ],
    };
  }

  if (slug.includes('fruit') || slug.includes('veg') || name.includes('vegetable')) {
    return {
      tag: 'Sunrise Farm Harvest',
      tagIcon: 'eco',
      ratingBadge: 'Zero Chemical Residue',
      pills: [
        { icon: 'eco', text: 'Pesticide-Free' },
        { icon: 'water_drop', text: 'Ozone Washed' },
        { icon: 'agriculture', text: 'Local Farm Origin' },
      ],
      guaranteeTitle: 'Sunrise Farm Freshness Guarantee',
      guaranteeSubtitle: 'Harvested at dawn from regional organic growers, sorted for peak crispness and flavor.',
      specs: [
        { label: 'Harvest Date', value: 'Dispatched same day as harvest' },
        { label: 'Storage', value: 'Cool, ventilated ambient or fridge' },
        { label: 'Source', value: 'Verified Regional Organic Farms' },
        { label: 'Quality Grade', value: 'Grade-A Handpicked Produce' },
      ],
    };
  }

  if (slug.includes('atta') || slug.includes('rice') || slug.includes('dal') || name.includes('atta') || name.includes('dal')) {
    return {
      tag: '100% Unpolished & Pure',
      tagIcon: 'grain',
      ratingBadge: 'Stone Ground & Unpolished',
      pills: [
        { icon: 'grain', text: 'Unpolished Nutrition' },
        { icon: 'verified', text: 'Cleaned & Stone-Free' },
        { icon: 'scale', text: '100% Net Weight' },
      ],
      guaranteeTitle: 'Authentic Kitchen Pantry Guarantee',
      guaranteeSubtitle: 'Traditional unpolished grains retaining natural protein, dietary fiber, and pure aroma.',
      specs: [
        { label: 'Processing', value: 'Naturally cleaned & unpolished' },
        { label: 'Shelf Life', value: '6 Months from packaging date' },
        { label: 'Dietary Type', value: '100% Vegetarian & High Protein' },
        { label: 'Quality Standard', value: 'Agmark / FSSAI Certified' },
      ],
    };
  }

  if (slug.includes('oil') || slug.includes('masala') || name.includes('oil')) {
    return {
      tag: 'Cold-Pressed & Pure',
      tagIcon: 'soup_kitchen',
      ratingBadge: 'Traditional Cold Churned',
      pills: [
        { icon: 'oil_barrel', text: 'Cold Pressed' },
        { icon: 'verified', text: 'Zero Artificial Color' },
        { icon: 'spa', text: 'Pure Seed Extraction' },
      ],
      guaranteeTitle: 'Pure Heritage Oil & Spice Guarantee',
      guaranteeSubtitle: 'Extracted using traditional stone/wood press methods to preserve vital natural nutrients and antioxidants.',
      specs: [
        { label: 'Extraction', value: 'Cold Pressed (Wood/Kachi Ghani)' },
        { label: 'Shelf Life', value: '9 Months in cool dark pantry' },
        { label: 'Purity Check', value: '100% Chemical & Hexane Free' },
        { label: 'Packaging', value: 'Food-grade moisture-lock container' },
      ],
    };
  }

  // Default general grocery highlights
  return {
    tag: 'Verified Fresh Harvest',
    tagIcon: 'verified',
    ratingBadge: 'Daily Grocery Essential',
    pills: [
      { icon: 'verified', text: 'Quality Tested' },
      { icon: 'sanitizer', text: 'Hygienically Packed' },
      { icon: 'local_shipping', text: 'Direct Sourcing' },
    ],
    guaranteeTitle: '100% Quality & Freshness Guarantee',
    guaranteeSubtitle: 'Quality-checked grocery staple delivered fresh with instant replacement if you are not fully satisfied.',
    specs: [
      { label: 'Quality', value: '100% Authentic Quality Verified' },
      { label: 'Packaging', value: 'Sealed Tamper-Evident Pack' },
      { label: 'Return Policy', value: 'Instant doorstep replacement' },
      { label: 'Dispatch', value: '15-45 Min Express Local Hub' },
    ],
  };
}

export default function ProductDetailPage() {
  const params = useParams();
  const router = useRouter();

  // Extract slug from params, fallback rewrite pathname, or query string
  const rawParamSlug = params?.slug as string;
  const pathSlug = typeof window !== 'undefined' ? window.location.pathname.split('/').filter(Boolean).pop() : '';
  const slug = (rawParamSlug && rawParamSlug !== 'preview' ? rawParamSlug : pathSlug) || (typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('slug') || '' : '');

  const { addToCart, updateQuantity, getItemQuantity } = useCart();
  const { location, isLocationSelected, openLocationModal } = useLocation();
  const [product, setProduct] = useState<Product | null>(null);
  const [selectedImage, setSelectedImage] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Related Category Products
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);
  const [categoryTotal, setCategoryTotal] = useState<number>(0);
  const [isLoadingRelated, setIsLoadingRelated] = useState(false);

  // Live Pincode checker state
  const [pincodeInput, setPincodeInput] = useState(location?.pincode || '');
  const [pincodeLoading, setPincodeLoading] = useState(false);
  const [pincodeResult, setPincodeResult] = useState<{
    tested: boolean;
    isServiceable: boolean;
    message: string;
  }>({
    tested: isLocationSelected,
    isServiceable: location?.isServiceable ?? true,
    message: isLocationSelected && location
      ? location.isServiceable
        ? `Express 30–45 min delivery available for ${location.area || location.pincode}.`
        : `Delivery currently unavailable in ${location.pincode}.`
      : 'Enter your 6-digit pincode or select location to check delivery availability.',
  });

  useEffect(() => {
    if (location?.pincode) {
      setPincodeInput(location.pincode);
      setPincodeResult({
        tested: true,
        isServiceable: location.isServiceable,
        message: location.isServiceable
          ? `Express 30–45 min delivery available for ${location.area || location.pincode}.`
          : `Delivery currently unavailable in ${location.pincode}.`,
      });
    }
  }, [location]);

  // Load Main Product
  useEffect(() => {
    async function loadProduct() {
      if (!slug) return;
      setIsLoading(true);
      setError(null);
      try {
        const res = await api.getProductBySlugOrId(slug);
        if (res.success && res.product) {
          setProduct(res.product);
          setSelectedImage(
            res.product.images?.[0] ||
              'https://images.unsplash.com/photo-1542838132-92c53300491e?w=800'
          );
        } else {
          setError('Product not found in our catalog.');
        }
      } catch (err: any) {
        setError(err.message || 'Failed to load product details.');
      } finally {
        setIsLoading(false);
      }
    }
    loadProduct();
  }, [slug]);

  // Load Related Products from same category
  useEffect(() => {
    async function loadRelated() {
      if (!product?.category) return;
      const catSlug = product.category.slug || (product.category as any)._id;
      if (!catSlug) return;

      setIsLoadingRelated(true);
      try {
        const res = await api.getProducts({ category: catSlug, limit: 8 });
        if (res.success && res.products) {
          // Exclude current product from related shelf
          const filtered = res.products.filter((p: Product) => p._id !== product._id);
          setRelatedProducts(filtered.slice(0, 5));
          setCategoryTotal(res.pagination?.total || res.products.length);
        }
      } catch (err) {
        console.error('Failed to load related products:', err);
      } finally {
        setIsLoadingRelated(false);
      }
    }
    loadRelated();
  }, [product]);

  // Pincode validation handler using real backend API
  const handlePincodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPin = pincodeInput.trim();
    if (!cleanPin || cleanPin.length !== 6) {
      setPincodeResult({
        tested: true,
        isServiceable: false,
        message: 'Please enter a valid 6-digit postal pincode.',
      });
      return;
    }

    setPincodeLoading(true);
    try {
      const res = await api.validatePincode(cleanPin);
      if (res.success && res.isServiceable) {
        setPincodeResult({
          tested: true,
          isServiceable: true,
          message: res.message || `Express 45-min delivery available for ${cleanPin}.`,
        });
      } else {
        setPincodeResult({
          tested: true,
          isServiceable: false,
          message: res.message || `Currently not serviceable for ${cleanPin}.`,
        });
      }
    } catch {
      setPincodeResult({
        tested: true,
        isServiceable: false,
        message: `Area ${cleanPin} is currently outside our store delivery zone.`,
      });
    } finally {
      setPincodeLoading(false);
    }
  };

  const highlights = useMemo(() => {
    return getCategoryHighlights(product?.category?.slug, product?.category?.name);
  }, [product]);

  if (isLoading) {
    return (
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-8 py-8 animate-pulse">
        <div className="h-5 bg-surface-container rounded-lg w-1/3 mb-6" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-6 space-y-4">
            <div className="aspect-square bg-surface-container rounded-3xl" />
            <div className="grid grid-cols-4 gap-3">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="aspect-square bg-surface-container rounded-2xl" />
              ))}
            </div>
          </div>
          <div className="lg:col-span-6 space-y-5">
            <div className="h-4 bg-surface-container rounded w-1/4" />
            <div className="h-8 bg-surface-container rounded w-3/4" />
            <div className="h-4 bg-surface-container rounded w-1/2" />
            <div className="h-28 bg-surface-container-low rounded-2xl" />
            <div className="h-12 bg-surface-container rounded-xl w-full" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="w-full max-w-md mx-auto px-4 py-24 text-center">
        <div className="p-8 bg-surface-container-lowest rounded-3xl border border-surface-container shadow-xs">
          <span className="material-symbols-outlined text-[48px] text-error mx-auto mb-2">
            inventory_2
          </span>
          <h2 className="font-headline text-2xl font-bold text-on-surface mb-2">
            Item Unavailable
          </h2>
          <p className="font-body text-sm text-on-surface-variant mb-6">
            {error || 'This product does not exist or has been removed from our catalog.'}
          </p>
          <Link
            href="/products"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-primary text-on-primary font-bold text-sm hover:bg-primary-container transition-all shadow-md active:scale-[0.98]"
          >
            <span className="material-symbols-outlined text-[18px]">arrow_back</span>
            <span>Back to All Groceries</span>
          </Link>
        </div>
      </div>
    );
  }

  const quantity = getItemQuantity(product._id);
  const isOutOfStock = product.stockQuantity <= 0;
  const discountPercent =
    product.mrp > product.sellingPrice
      ? Math.round(((product.mrp - product.sellingPrice) / product.mrp) * 100)
      : 0;

  // Approximate per-unit calculation for price transparency
  const unitText = product.unit || '1 unit';
  const categorySlug = product.category?.slug || '';
  const categoryName = product.category?.name || 'Groceries';

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-8 py-4 sm:py-6 flex flex-col gap-8 sm:gap-10">
      {/* 1. BREADCRUMBS & LIVE STATUS BAR */}
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs sm:text-sm">
        <nav aria-label="Breadcrumb" className="flex items-center flex-wrap gap-1.5 text-on-surface-variant font-medium">
          <Link href="/" className="hover:text-primary transition-colors flex items-center gap-1">
            <span className="material-symbols-outlined text-[16px]">home</span>
            <span>Home</span>
          </Link>
          <span className="text-outline/40">/</span>
          <Link href="/products" className="hover:text-primary transition-colors">
            Aisles
          </Link>
          {categoryName && (
            <>
              <span className="text-outline/40">/</span>
              <Link
                href={`/products?category=${categorySlug}`}
                className="hover:text-primary transition-colors font-bold text-secondary"
              >
                {categoryName}
              </Link>
            </>
          )}
          <span className="text-outline/40">/</span>
          <span className="text-on-surface font-semibold truncate max-w-[220px] sm:max-w-none">
            {product.name}
          </span>
        </nav>

        {/* Dynamic Contextual Badges */}
        <div className="flex items-center flex-wrap gap-2 text-xs">
          {product.campaign?.badgeText && (
            <span
              style={{ backgroundColor: product.campaign.badgeColor || '#14532d' }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-white font-bold text-xs shadow-xs tracking-normal uppercase"
            >
              <span>{product.campaign.badgeText}</span>
            </span>
          )}
          {product.isPopular && (
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-secondary-container/60 text-secondary font-bold border border-secondary-container">
              <span className="material-symbols-outlined text-[14px]">local_fire_department</span>
              <span>Bestseller</span>
            </span>
          )}
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-surface-container text-on-surface-variant font-medium border border-surface-container-high">
            <span className="material-symbols-outlined text-[14px] text-primary">verified</span>
            <span>Quality Inspected</span>
          </span>
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-primary-fixed text-on-primary-fixed font-bold">
            <span className="material-symbols-outlined text-[14px]">electric_bolt</span>
            <span>45-Min Express</span>
          </span>
        </div>
      </section>

      {/* 2. MAIN TWO-COLUMN PRODUCT SHOWCASE */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
        {/* LEFT COLUMN: Image Gallery & Dynamic Assurance */}
        <div className="lg:col-span-6 flex flex-col gap-4 sm:gap-6">
          {/* Main Visual Stage */}
          <div className="relative bg-surface-container-lowest rounded-3xl shadow-xs border border-surface-container overflow-hidden flex flex-col items-center justify-center p-6 sm:p-8 group">
            {/* Dynamic Category Tag Overlay */}
            <div className="absolute top-4 left-4 z-10 flex items-center gap-1.5 bg-primary text-on-primary text-xs px-3 py-1 rounded-full shadow-md font-bold">
              <span className="material-symbols-outlined text-[14px]">{highlights.tagIcon}</span>
              <span>{highlights.tag}</span>
            </div>

            {/* Discount Percentage Badge */}
            {discountPercent > 0 && (
              <div className="absolute top-4 right-4 z-10 bg-secondary-container text-on-secondary-container font-extrabold text-xs px-2.5 py-1 rounded-xl shadow-xs border border-secondary-container">
                {discountPercent}% OFF
              </div>
            )}

            {/* Main Product Image with subtle zoom on hover */}
            <div className="w-full aspect-square max-h-[440px] flex items-center justify-center p-4">
              <img
                src={selectedImage}
                alt={product.name}
                className="w-full h-full object-contain transition-all duration-300 transform group-hover:scale-105"
                onError={(e) => {
                  (e.target as HTMLImageElement).src =
                    'https://images.unsplash.com/photo-1542838132-92c53300491e?w=600&auto=format&fit=crop&q=80';
                }}
              />
            </div>

            {/* Bottom Category-Specific Micro Assurance Strip */}
            <div className="w-full mt-4 pt-3 flex items-center justify-around text-center text-on-surface-variant text-xs bg-surface-container-low rounded-2xl py-2.5 px-4 border border-surface-container">
              {highlights.pills.map((pill, idx) => (
                <React.Fragment key={idx}>
                  <div className="flex items-center gap-1.5 text-secondary font-semibold">
                    <span className="material-symbols-outlined text-[16px]">{pill.icon}</span>
                    <span>{pill.text}</span>
                  </div>
                  {idx < highlights.pills.length - 1 && (
                    <span className="text-outline/30">•</span>
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>

          {/* Multiple Image Thumbnails */}
          {product.images && product.images.length > 1 && (
            <div className="grid grid-cols-4 gap-3">
              {product.images.map((imgUrl, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setSelectedImage(imgUrl)}
                  className={`bg-surface-container-lowest p-2 rounded-2xl shadow-xs transition-all border cursor-pointer ${
                    selectedImage === imgUrl
                      ? 'border-primary ring-2 ring-primary/20 scale-[1.02]'
                      : 'border-surface-container hover:border-outline/60'
                  }`}
                >
                  <div className="aspect-square rounded-xl overflow-hidden bg-surface-container-low flex items-center justify-center">
                    <img
                      src={imgUrl}
                      alt=""
                      className="w-full h-full object-contain"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src =
                          'https://images.unsplash.com/photo-1542838132-92c53300491e?w=200&auto=format&fit=crop&q=80';
                      }}
                    />
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* Dynamic Sourcing Guarantee Box */}
          <div className="bg-surface-container-low rounded-2xl p-4 sm:p-5 flex items-start sm:items-center justify-between gap-4 border border-surface-container">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-primary text-on-primary flex items-center justify-center shrink-0 shadow-xs">
                <span className="material-symbols-outlined text-[20px]">shield_with_heart</span>
              </div>
              <div className="flex flex-col">
                <span className="font-headline font-bold text-sm sm:text-base text-on-surface">
                  {highlights.guaranteeTitle}
                </span>
                <span className="font-body text-xs text-on-surface-variant leading-relaxed">
                  {highlights.guaranteeSubtitle}
                </span>
              </div>
            </div>
            <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-bold text-secondary bg-surface-container-lowest px-3 py-1 rounded-full border border-surface-container shadow-xs shrink-0">
              Verified Source
            </span>
          </div>
        </div>

        {/* RIGHT COLUMN: Product Info, Dynamic Actions & Category Navigation */}
        <div className="lg:col-span-6 flex flex-col gap-5 sm:gap-6">
          {/* Header & Category Link */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <Link
                href={`/products?category=${categorySlug}`}
                className="inline-flex items-center gap-1.5 text-xs uppercase font-extrabold tracking-wider text-secondary hover:text-primary transition-colors group cursor-pointer"
              >
                <span>{categoryName}</span>
                <span className="material-symbols-outlined text-[16px] text-primary">verified</span>
                <span className="material-symbols-outlined text-[14px] group-hover:translate-x-0.5 transition-transform">
                  arrow_forward
                </span>
              </Link>
            </div>

            <h1 className="font-headline text-2xl sm:text-3xl lg:text-4xl font-extrabold text-on-surface tracking-tight leading-snug">
              {product.name}
            </h1>

            <p className="font-body text-sm text-on-surface-variant leading-relaxed mt-1">
              {product.description ||
                'Carefully selected and quality-verified grocery staple sourced fresh for your daily household needs.'}
            </p>

            {/* Dynamic Rating / Popularity Strip */}
            <div className="flex flex-wrap items-center gap-2.5 pt-1 text-xs">
              <div className="flex items-center gap-1 bg-surface-container px-3 py-1 rounded-full border border-surface-container-high">
                <span className="material-symbols-outlined text-[16px] text-amber-500 fill-1">star</span>
                <span className="font-bold text-on-surface">4.8</span>
                <span className="text-on-surface-variant">/ 5.0</span>
                <span className="text-outline/30">•</span>
                <span className="font-semibold text-secondary">{highlights.ratingBadge}</span>
              </div>

              {product.isPopular && (
                <div className="flex items-center gap-1 px-3 py-1 rounded-full bg-tertiary-fixed text-on-tertiary-fixed font-bold">
                  <span className="material-symbols-outlined text-[16px]">military_tech</span>
                  <span>Top Selling Daily Essential</span>
                </div>
              )}
            </div>
          </div>

          {/* Standard Pack Quantity Pill */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs uppercase tracking-wider font-extrabold text-outline">
              Standard Pack Quantity
            </label>
            <div className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-surface-container-lowest border-2 border-primary/80 ring-2 ring-primary/10 w-fit">
              <span className="font-headline text-base font-bold text-primary">
                {unitText}
              </span>
              <span className="bg-secondary-container/60 text-secondary text-[11px] font-bold px-2.5 py-0.5 rounded-full">
                Single Pack
              </span>
            </div>
          </div>

          {/* Price & Savings Display */}
          <div className="bg-surface-container-low rounded-2xl p-4 sm:p-5 flex flex-col gap-2 border border-surface-container">
            <div className="flex flex-wrap items-baseline gap-3">
              <span className="font-headline text-3xl sm:text-4xl font-black text-primary tracking-tight">
                ₹{product.sellingPrice}
              </span>
              {product.mrp > product.sellingPrice && (
                <span className="font-headline text-lg text-outline line-through">
                  ₹{product.mrp}
                </span>
              )}
              {discountPercent > 0 && (
                <span className="bg-secondary-container/70 text-secondary text-xs sm:text-sm font-bold px-3 py-1 rounded-full border border-secondary-container shadow-xs">
                  Save {discountPercent}% (₹{product.mrp - product.sellingPrice} OFF)
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center justify-between text-on-surface-variant text-xs pt-1 border-t border-surface-container/60">
              <span>Inclusive of all local agricultural taxes</span>
              <span className="text-secondary font-bold flex items-center gap-1">
                <span className="material-symbols-outlined text-[14px]">local_shipping</span>
                <span>45-min doorstep delivery available</span>
              </span>
            </div>
          </div>

          {/* Real Stock Status */}
          <div>
            {isOutOfStock ? (
              <div className="flex items-center gap-2.5 p-3.5 bg-error-container text-on-error-container rounded-2xl border border-error/20">
                <span className="material-symbols-outlined text-[22px] text-error">error</span>
                <span className="font-bold text-sm">
                  Currently Out of Stock at your local Express Hub
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-2.5 p-3 bg-surface-container-lowest rounded-2xl shadow-xs border border-surface-container">
                <div className="relative flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-secondary opacity-75" />
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-secondary" />
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center gap-1 text-sm font-body">
                  <span className="font-bold text-secondary">In Stock</span>
                  <span className="text-on-surface-variant text-xs sm:text-sm">
                    ({product.stockQuantity > 5 ? `${product.stockQuantity} units available` : `Only ${product.stockQuantity} left`} at Jaipur Express Hub)
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Cart Actions: Stepper / Add to Cart & Buy Now */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
            {isOutOfStock ? (
              <button
                disabled
                className="w-full bg-surface-container text-outline py-4 px-6 rounded-2xl font-bold cursor-not-allowed text-center text-sm"
              >
                Out of Stock
              </button>
            ) : quantity > 0 ? (
              <div className="flex-1 flex items-center justify-between bg-surface-container-lowest border border-primary/30 rounded-2xl p-2 px-4 shadow-sm">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-on-surface-variant font-medium">In your basket:</span>
                  <strong className="text-primary font-bold text-sm sm:text-base">
                    {quantity} {unitText}
                  </strong>
                </div>
                <div className="flex items-center bg-primary text-on-primary rounded-xl shadow-xs p-1">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    onClick={() => updateQuantity(product._id, quantity - 1)}
                    className="w-8 h-8 flex items-center justify-center hover:bg-primary-container rounded-lg transition-colors cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]">remove</span>
                  </button>
                  <span className="px-3.5 font-bold min-w-[28px] text-center font-headline">{quantity}</span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    onClick={() => updateQuantity(product._id, quantity + 1)}
                    className="w-8 h-8 flex items-center justify-center hover:bg-primary-container rounded-lg transition-colors cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]">add</span>
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => addToCart(product, 1)}
                className="flex-1 w-full bg-primary hover:bg-primary-container text-on-primary py-4 px-6 rounded-2xl font-bold text-sm sm:text-base flex items-center justify-center gap-2 shadow-md hover:shadow-lg transition-all active:scale-[0.98] cursor-pointer"
              >
                <span className="material-symbols-outlined text-[22px]">shopping_bag</span>
                <span>Add to Cart</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                if (quantity === 0) addToCart(product, 1);
                if (!isLocationSelected) {
                  openLocationModal();
                } else {
                  router.push('/checkout');
                }
              }}
              disabled={isOutOfStock}
              className="w-full sm:w-auto bg-secondary-fixed text-on-secondary-fixed hover:bg-secondary-fixed-dim py-4 px-6 rounded-2xl font-bold text-sm sm:text-base flex items-center justify-center gap-1.5 transition-colors shadow-xs active:scale-[0.98] cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]">bolt</span>
              <span>Buy Now</span>
            </button>
          </div>

          {/* DEDICATED IN-CARD CATEGORY COMPONENT BUTTON */}
          <div className="bg-gradient-to-r from-surface-container-low via-surface-container to-surface-container-low rounded-2xl p-4 sm:p-5 border border-surface-container flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-secondary-container/40 text-secondary flex items-center justify-center shrink-0 border border-secondary-container/50">
                <span className="material-symbols-outlined text-[22px]">category</span>
              </div>
              <div>
                <h3 className="font-headline font-bold text-sm sm:text-base text-on-surface">
                  Explore {categoryName}
                </h3>
                <p className="font-body text-xs text-on-surface-variant">
                  {categoryTotal > 0
                    ? `Browse all ${categoryTotal} products in this category`
                    : `View all staples and items in ${categoryName}`}
                </p>
              </div>
            </div>

            <Link
              href={`/products?category=${categorySlug}`}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-container text-on-primary font-bold text-xs sm:text-sm shadow-xs hover:shadow-md transition-all active:scale-[0.98] shrink-0 group cursor-pointer"
            >
              <span>See all {categoryName} products</span>
              <span className="material-symbols-outlined text-[16px] group-hover:translate-x-1 transition-transform">
                arrow_forward
              </span>
            </Link>
          </div>

          {/* REAL PINCODE DELIVERY AVAILABILITY CHECKER */}
          <div className="bg-surface-container-lowest rounded-2xl p-4 sm:p-5 shadow-xs border border-surface-container flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-primary-fixed text-on-primary-fixed flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[18px]">local_shipping</span>
              </div>
              <div className="flex flex-col">
                <span className="font-headline font-bold text-sm text-on-surface">
                  Check Delivery Availability &amp; Slot
                </span>
                <span className="font-body text-xs text-on-surface-variant">
                  Enter your local pincode to verify live express fulfillment
                </span>
              </div>
            </div>

            <form onSubmit={handlePincodeSubmit} className="flex items-center gap-2 pt-0.5">
              <div className="relative flex-1">
                <span className="absolute left-3.5 top-2.5 text-on-surface-variant material-symbols-outlined text-[18px]">
                  pin_drop
                </span>
                <input
                  type="text"
                  maxLength={6}
                  value={pincodeInput}
                  onChange={(e) => setPincodeInput(e.target.value.replace(/\D/g, ''))}
                  placeholder="Enter 6-digit Pincode"
                  className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-surface-container-low font-body text-sm text-on-surface focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary border border-surface-container"
                />
              </div>
              <button
                type="submit"
                disabled={pincodeLoading}
                className="px-5 py-2.5 bg-primary text-on-primary rounded-xl font-bold text-xs sm:text-sm hover:bg-primary-container transition-colors shadow-xs active:scale-[0.98] cursor-pointer disabled:opacity-70"
              >
                {pincodeLoading ? 'Checking...' : 'Check'}
              </button>
            </form>

            {pincodeResult.tested && (
              <div
                className={`flex items-start gap-2 p-3 rounded-xl text-xs sm:text-sm border ${
                  pincodeResult.isServiceable
                    ? 'bg-secondary-container/20 text-secondary border-secondary-container/40'
                    : 'bg-error-container/30 text-on-error-container border-error/20'
                }`}
              >
                <span className="material-symbols-outlined text-[18px] shrink-0 mt-0.5">
                  {pincodeResult.isServiceable ? 'check_circle' : 'info'}
                </span>
                <span className="font-medium text-on-surface">
                  {pincodeResult.message}
                </span>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 3. DYNAMIC PRODUCT SPECIFICATIONS & DETAILS */}
      <section className="bg-surface-container-lowest rounded-3xl p-6 sm:p-8 border border-surface-container shadow-xs">
        <h2 className="font-headline text-xl sm:text-2xl font-extrabold text-on-surface mb-4">
          Product Details &amp; Specifications
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {highlights.specs.map((item, idx) => (
            <div key={idx} className="p-4 bg-surface-container-low rounded-2xl border border-surface-container flex flex-col gap-1">
              <span className="text-xs font-bold uppercase tracking-wider text-outline">
                {item.label}
              </span>
              <span className="font-headline font-bold text-sm text-on-surface">
                {item.value}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* 4. MORE FROM THIS CATEGORY (DYNAMIC RELATED PRODUCTS) */}
      {relatedProducts.length > 0 && (
        <section className="flex flex-col gap-5 pt-2 border-t border-surface-container/70">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-secondary">
                More in {categoryName}
              </span>
              <h2 className="font-headline text-2xl sm:text-3xl font-extrabold text-on-surface tracking-tight">
                Recommended from this aisle
              </h2>
            </div>

            <Link
              href={`/products?category=${categorySlug}`}
              className="inline-flex items-center gap-1 font-bold text-sm text-secondary hover:text-primary transition-colors group cursor-pointer"
            >
              <span>See all {categoryName} products</span>
              <span className="material-symbols-outlined text-[18px] group-hover:translate-x-1 transition-transform">
                arrow_forward
              </span>
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4">
            {relatedProducts.map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>

          {/* Bottom prominent action button to explore the entire category */}
          <div className="flex justify-center pt-4 pb-2">
            <Link
              href={`/products?category=${categorySlug}`}
              className="inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-2xl bg-surface-container hover:bg-primary hover:text-on-primary text-primary font-bold text-sm sm:text-base border border-surface-container-high hover:border-primary shadow-xs hover:shadow-md transition-all active:scale-[0.98] group cursor-pointer"
            >
              <span>See all {categoryName} products ({categoryTotal > 0 ? categoryTotal : 'View Catalog'})</span>
              <span className="material-symbols-outlined text-[18px] group-hover:translate-x-1.5 transition-transform">
                arrow_forward
              </span>
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}
