'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { api } from '../../../lib/api';
import { Product } from '../../../lib/types';
import { useCart } from '../../../context/CartContext';

export default function ProductDetailPage() {
  const params = useParams();
  const router = useRouter();
  const slug = params?.slug as string;

  const { addToCart, updateQuantity, getItemQuantity, openCartDrawer } = useCart();
  const [product, setProduct] = useState<Product | null>(null);
  const [selectedImage, setSelectedImage] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Local Pincode checker state
  const [pincodeCheck, setPincodeCheck] = useState('560038');
  const [pincodeStatus, setPincodeStatus] = useState<'available' | 'unavailable' | null>('available');

  useEffect(() => {
    async function loadProduct() {
      if (!slug) return;
      setIsLoading(true);
      try {
        const res = await api.getProductBySlugOrId(slug);
        if (res.success && res.product) {
          setProduct(res.product);
          setSelectedImage(
            res.product.images?.[0] ||
              'https://images.unsplash.com/photo-1542838132-92c53300491e?w=800'
          );
        } else {
          setError('Product not found');
        }
      } catch (err: any) {
        setError(err.message || 'Failed to load product details');
      } finally {
        setIsLoading(false);
      }
    }
    loadProduct();
  }, [slug]);

  if (isLoading) {
    return (
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-8 py-space-xl">
        <div className="animate-pulse space-y-space-lg">
          <div className="h-6 bg-surface-container rounded w-1/3" />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter">
            <div className="lg:col-span-6 space-y-space-md">
              <div className="h-[440px] bg-surface-container-high rounded-2xl" />
              <div className="grid grid-cols-4 gap-space-sm">
                <div className="h-20 bg-surface-container rounded-xl" />
                <div className="h-20 bg-surface-container rounded-xl" />
                <div className="h-20 bg-surface-container rounded-xl" />
                <div className="h-20 bg-surface-container rounded-xl" />
              </div>
            </div>
            <div className="lg:col-span-6 space-y-space-md">
              <div className="h-5 bg-surface-container rounded w-1/4" />
              <div className="h-10 bg-surface-container-high rounded w-3/4" />
              <div className="h-6 bg-surface-container rounded w-1/2" />
              <div className="h-24 bg-surface-container-low rounded-2xl" />
              <div className="h-12 bg-surface-container-high rounded-xl w-2/3" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="w-full max-w-md mx-auto px-4 py-28 text-center">
        <div className="p-8 bg-surface-container-lowest rounded-3xl border border-surface-container shadow-xs">
          <span className="material-symbols-outlined text-[48px] text-error mx-auto mb-2">
            sentiment_dissatisfied
          </span>
          <h2 className="font-headline-sm text-headline-sm text-on-surface font-bold mb-2">
            Item Unavailable
          </h2>
          <p className="font-body-md text-body-md text-on-surface-variant mb-6">
            {error || 'This product does not exist in our catalog.'}
          </p>
          <Link
            href="/products"
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-primary text-on-primary font-label-md text-label-md hover:bg-primary-container transition-colors shadow-sm"
          >
            <span className="material-symbols-outlined text-[18px]">arrow_back</span>
            Back to Catalog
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

  const handlePincodeCheck = (e: React.FormEvent) => {
    e.preventDefault();
    if (/^\d{6}$/.test(pincodeCheck.trim())) {
      setPincodeStatus('available');
    } else {
      setPincodeStatus('unavailable');
    }
  };

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-8 py-space-md flex flex-col gap-space-lg">
      {/* 1. BREADCRUMBS & BADGES BAR */}
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-space-sm">
        <nav aria-label="Breadcrumb" className="flex items-center flex-wrap gap-space-xs text-on-surface-variant font-label-md text-label-md">
          <Link href="/" className="hover:text-primary transition-colors flex items-center gap-1">
            <span className="material-symbols-outlined text-[16px]">home</span>Home
          </Link>
          <span className="text-outline-variant">/</span>
          <Link href="/products" className="hover:text-primary transition-colors">
            Aisles
          </Link>
          {product.category?.name && (
            <>
              <span className="text-outline-variant">/</span>
              <Link
                href={`/products?category=${product.category.slug || product.category._id}`}
                className="hover:text-primary transition-colors"
              >
                {product.category.name}
              </Link>
            </>
          )}
          <span className="text-outline-variant">/</span>
          <span className="text-on-surface font-semibold truncate max-w-[220px] sm:max-w-none">
            {product.name}
          </span>
        </nav>

        <div className="flex items-center flex-wrap gap-space-xs">
          <span className="inline-flex items-center gap-1 px-space-sm py-0.5 rounded-full bg-secondary-container text-on-secondary-container font-label-sm text-label-sm font-bold">
            <span className="material-symbols-outlined text-[14px]">eco</span>
            100% Certified Organic
          </span>
          <span className="inline-flex items-center gap-1 px-space-sm py-0.5 rounded-full bg-surface-container-high text-on-surface-variant font-label-sm text-label-sm font-medium">
            <span className="material-symbols-outlined text-[14px]">verified</span>
            Quality Inspected
          </span>
          <span className="inline-flex items-center gap-1 px-space-sm py-0.5 rounded-full bg-primary-fixed text-on-primary-fixed font-label-sm text-label-sm font-bold">
            <span className="material-symbols-outlined text-[14px]">bolt</span>
            45-Min Express Dispatch
          </span>
        </div>
      </section>

      {/* 2. MAIN TWO-COLUMN PRODUCT SHOWCASE */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-space-xl">
        {/* LEFT COLUMN: Image Gallery & Quality Badges */}
        <div className="lg:col-span-6 flex flex-col gap-space-md">
          {/* Large Image Stage */}
          <div className="relative bg-surface-container-lowest rounded-2xl shadow-xs border border-surface-container overflow-hidden flex flex-col items-center justify-center p-space-lg group">
            {/* Freshness Tag Overlay */}
            <div className="absolute top-space-md left-space-md z-10 flex items-center gap-1.5 bg-primary text-on-primary font-label-sm text-label-sm px-space-sm py-1 rounded-full shadow-md font-bold">
              <span className="w-2 h-2 rounded-full bg-secondary-container animate-pulse" />
              <span>Fresh Morning Harvest</span>
            </div>

            {/* Main Image */}
            <div className="w-full aspect-square max-h-[420px] flex items-center justify-center p-space-md">
              <img
                src={selectedImage}
                alt={product.name}
                className="w-full h-full object-contain transition-all duration-300 transform group-hover:scale-105"
              />
            </div>

            {/* Bottom Micro Assurance Banner */}
            <div className="w-full mt-space-sm pt-space-sm flex items-center justify-around text-center text-on-surface-variant font-label-sm text-label-sm bg-surface-container-low rounded-xl py-space-sm px-space-md border border-surface-container">
              <div className="flex items-center gap-1 text-secondary font-semibold">
                <span className="material-symbols-outlined text-[16px]">lock</span>
                <span>Moisture Locked</span>
              </div>
              <span className="text-outline-variant">•</span>
              <div className="flex items-center gap-1 text-secondary font-semibold">
                <span className="material-symbols-outlined text-[16px]">sanitizer</span>
                <span>Touchless Packed</span>
              </div>
              <span className="text-outline-variant">•</span>
              <div className="flex items-center gap-1 text-secondary font-semibold">
                <span className="material-symbols-outlined text-[16px]">agriculture</span>
                <span>Direct Farm Origin</span>
              </div>
            </div>
          </div>

          {/* Thumbnails Strip */}
          {product.images && product.images.length > 1 && (
            <div className="grid grid-cols-4 gap-space-sm">
              {product.images.map((imgUrl, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setSelectedImage(imgUrl)}
                  className={`bg-surface-container-lowest p-2 rounded-xl shadow-xs transition-all border ${
                    selectedImage === imgUrl
                      ? 'border-primary ring-2 ring-primary/20'
                      : 'border-surface-container hover:border-outline'
                  }`}
                >
                  <div className="aspect-square rounded-lg overflow-hidden bg-surface-container-low flex items-center justify-center">
                    <img src={imgUrl} alt="" className="w-full h-full object-contain" />
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* Sourcing Credibility Row */}
          <div className="bg-surface-container-low rounded-2xl p-space-md flex items-center justify-between gap-space-sm border border-surface-container">
            <div className="flex items-center gap-space-sm">
              <div className="w-10 h-10 rounded-full bg-primary text-on-primary flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[22px]">shield_with_heart</span>
              </div>
              <div className="flex flex-col">
                <span className="font-title-md text-title-md text-on-surface font-bold">
                  100% Quality Freshness Guarantee
                </span>
                <span className="font-body-sm text-body-sm text-on-surface-variant">
                  Sourced directly across verified local farmer cooperatives
                </span>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 font-label-sm text-label-sm text-secondary font-bold bg-surface-container-lowest px-space-sm py-1 rounded-full shadow-xs">
              Batch Verified
            </span>
          </div>
        </div>

        {/* RIGHT COLUMN: Product Information & Purchase Actions */}
        <div className="lg:col-span-6 flex flex-col gap-space-md">
          {/* Brand & Title Header */}
          <div className="flex flex-col gap-space-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-space-xs font-label-md text-label-md text-secondary">
                <span className="font-bold tracking-wider uppercase">
                  {product.category?.name || 'Farm & Fresh'} • Direct Harvest
                </span>
                <span className="material-symbols-outlined text-primary text-[18px]">verified</span>
              </div>
              <button
                type="button"
                className="w-10 h-10 rounded-full bg-surface-container-low hover:bg-surface-container text-on-surface-variant hover:text-error flex items-center justify-center transition-all shadow-xs"
              >
                <span className="material-symbols-outlined text-[22px]">favorite</span>
              </button>
            </div>

            <h1 className="font-headline-lg text-headline-lg text-on-surface tracking-tight leading-tight">
              {product.name}
            </h1>

            <p className="font-body-md text-body-md text-on-surface-variant">
              {product.description ||
                'Carefully selected and quality-verified grocery staple sourced fresh for your daily household needs.'}
            </p>

            {/* Rating & ranking badge */}
            <div className="flex flex-wrap items-center gap-space-md pt-space-xs">
              <div className="flex items-center gap-1 bg-surface-container px-space-sm py-1 rounded-full">
                <span className="material-symbols-outlined text-[18px] text-amber-500">star</span>
                <span className="font-title-md text-title-md text-on-surface font-bold">4.9</span>
                <span className="text-on-surface-variant font-body-sm text-body-sm">/ 5.0</span>
                <span className="text-outline-variant">•</span>
                <span className="font-label-md text-label-md text-secondary">Verified Local Harvest</span>
              </div>
              <div className="flex items-center gap-1 px-space-sm py-1 rounded-full bg-tertiary-fixed text-on-tertiary-fixed font-label-sm text-label-sm font-semibold">
                <span className="material-symbols-outlined text-[16px]">military_tech</span>
                Top Selling Daily Essential
              </div>
            </div>
          </div>

          {/* Unit Size Spec */}
          <div className="flex flex-col gap-space-xs pt-space-xs">
            <label className="font-label-md text-label-md text-on-surface uppercase tracking-wider font-bold">
              Standard Pack Quantity
            </label>
            <div className="inline-flex items-center gap-2 p-3 rounded-xl bg-surface-container-lowest border border-primary ring-2 ring-primary/20 w-fit">
              <span className="font-title-md text-title-md text-primary font-bold">
                {product.unit || '1 Unit'}
              </span>
              <span className="bg-secondary text-on-secondary font-label-sm text-label-sm px-2 py-0.5 rounded-full font-bold">
                Direct Harvest
              </span>
            </div>
          </div>

          {/* Price Block */}
          <div className="bg-surface-container-low rounded-2xl p-space-md flex flex-col gap-space-xs border border-surface-container">
            <div className="flex flex-wrap items-baseline gap-space-md">
              <div className="flex items-baseline gap-2">
                <span className="font-display-lg text-display-lg text-primary font-bold">
                  ₹{product.sellingPrice}
                </span>
                {product.mrp > product.sellingPrice && (
                  <span className="font-title-md text-title-md text-outline line-through">
                    ₹{product.mrp}
                  </span>
                )}
              </div>
              {discountPercent > 0 && (
                <span className="bg-secondary-container text-on-secondary-container font-label-md text-label-md px-space-sm py-1 rounded-full font-bold shadow-xs">
                  Save {discountPercent}% (₹{product.mrp - product.sellingPrice} OFF)
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center justify-between text-on-surface-variant font-body-sm text-body-sm pt-1">
              <span>Inclusive of all local agricultural taxes</span>
              <span className="text-secondary font-semibold">45-min doorstep delivery available</span>
            </div>
          </div>

          {/* Stock Availability Indicator */}
          <div>
            {isOutOfStock ? (
              <div className="flex items-center gap-space-sm p-space-md bg-error-container text-on-error-container rounded-xl">
                <span className="material-symbols-outlined text-[24px] text-error">error</span>
                <span className="font-title-md text-title-md font-bold text-error">
                  Currently Out of Stock at your local Express Hub
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-space-sm p-space-sm bg-surface-container-lowest rounded-xl shadow-xs border border-surface-container">
                <div className="relative flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-secondary opacity-75" />
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-secondary" />
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center gap-1 text-on-surface font-body-md text-body-md">
                  <span className="font-bold text-secondary">In Stock</span>
                  <span className="text-on-surface-variant">
                    ({product.stockQuantity > 5 ? `${product.stockQuantity} units available` : `Only ${product.stockQuantity} left`} at Express Hub)
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Quantity Stepper & CTAs */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-space-sm pt-2">
            {isOutOfStock ? (
              <button
                disabled
                className="w-full bg-surface-container text-outline py-3 px-space-lg rounded-xl font-label-lg text-label-lg font-bold cursor-not-allowed text-center"
              >
                Out of Stock
              </button>
            ) : quantity > 0 ? (
              <div className="flex-1 flex items-center justify-between bg-surface-container-lowest border border-surface-container rounded-xl p-2 px-4 shadow-xs">
                <div className="flex items-center gap-2">
                  <span className="font-label-sm text-label-sm text-on-surface-variant">In cart:</span>
                  <strong className="text-primary font-bold text-base">{quantity} {product.unit}</strong>
                </div>
                <div className="flex items-center bg-primary text-on-primary rounded-lg shadow-sm px-1 py-1 font-label-md text-label-md">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    onClick={() => updateQuantity(product._id, quantity - 1)}
                    className="w-7 h-7 flex items-center justify-center hover:bg-primary-container rounded transition-colors"
                  >
                    <span className="material-symbols-outlined text-[18px]">remove</span>
                  </button>
                  <span className="px-3 font-bold min-w-[24px] text-center">{quantity}</span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    onClick={() => updateQuantity(product._id, quantity + 1)}
                    className="w-7 h-7 flex items-center justify-center hover:bg-primary-container rounded transition-colors"
                  >
                    <span className="material-symbols-outlined text-[18px]">add</span>
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => addToCart(product, 1)}
                className="flex-1 w-full bg-primary hover:bg-primary-container text-on-primary py-3 px-space-lg rounded-xl font-label-lg text-label-lg flex items-center justify-center gap-space-sm shadow-md transition-all active:scale-[0.98] font-bold"
              >
                <span className="material-symbols-outlined text-[22px]">shopping_bag</span>
                <span>Add to Cart</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                if (quantity === 0) addToCart(product, 1);
                router.push('/checkout');
              }}
              disabled={isOutOfStock}
              className="w-full sm:w-auto bg-secondary-fixed text-on-secondary-fixed hover:bg-secondary-fixed-dim py-3 px-space-lg rounded-xl font-label-lg text-label-lg flex items-center justify-center gap-space-xs transition-colors shadow-xs font-bold"
            >
              <span className="material-symbols-outlined text-[20px]">bolt</span>
              <span>Buy Now</span>
            </button>
          </div>

          {/* PINCODE DELIVERY AVAILABILITY CHECKER */}
          <div className="bg-surface-container-lowest rounded-2xl p-space-md shadow-xs border border-surface-container flex flex-col gap-space-sm mt-2">
            <div className="flex items-center gap-space-sm">
              <div className="w-8 h-8 rounded-full bg-primary-fixed text-on-primary-fixed flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[18px]">local_shipping</span>
              </div>
              <div className="flex flex-col">
                <span className="font-title-md text-title-md text-on-surface font-bold">
                  Check Delivery Availability &amp; Slot
                </span>
                <span className="font-body-sm text-body-sm text-on-surface-variant">
                  Enter your pincode for live fulfillment times
                </span>
              </div>
            </div>

            <form onSubmit={handlePincodeCheck} className="flex items-center gap-space-xs pt-1">
              <div className="relative flex-1">
                <span className="absolute left-3 top-2.5 text-on-surface-variant material-symbols-outlined text-[18px]">
                  pin_drop
                </span>
                <input
                  type="text"
                  maxLength={6}
                  value={pincodeCheck}
                  onChange={(e) => setPincodeCheck(e.target.value)}
                  placeholder="Enter 6-digit Pincode"
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-surface-container-low font-body-md text-body-md text-on-surface focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary border border-surface-container"
                />
              </div>
              <button
                type="submit"
                className="px-space-md py-2 bg-primary text-on-primary rounded-xl font-label-md text-label-md hover:bg-primary-container transition-colors shadow-xs font-bold"
              >
                Check
              </button>
            </form>

            {pincodeStatus === 'available' && (
              <div className="flex items-start gap-space-xs p-space-sm bg-surface-container-low rounded-xl text-secondary border border-surface-container">
                <span className="material-symbols-outlined text-[20px] text-secondary mt-0.5">
                  check_circle
                </span>
                <div className="flex flex-col font-body-sm text-body-sm">
                  <span className="font-bold text-on-surface">
                    ✓ 45-Min Express Delivery available for {pincodeCheck}
                  </span>
                  <span className="text-on-surface-variant">
                    Order within 45 mins to receive fresh harvest in the next dispatch slot.
                  </span>
                </div>
              </div>
            )}

            {pincodeStatus === 'unavailable' && (
              <div className="flex items-start gap-space-xs p-space-sm bg-error-container text-on-error-container rounded-xl">
                <span className="material-symbols-outlined text-[20px] text-error mt-0.5">
                  info
                </span>
                <div className="flex flex-col font-body-sm text-body-sm">
                  <span className="font-bold text-error">
                    Express delivery unavailable for this pin code.
                  </span>
                  <span className="text-on-surface-variant">
                    Please enter a valid 6-digit local city pincode (e.g. 560038).
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 3. PRODUCT HIGHLIGHTS & NUTRITION TABS */}
      <section className="flex flex-col gap-space-lg pt-space-md">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter">
          <div className="bg-surface-container-lowest p-space-md rounded-2xl shadow-xs border border-surface-container flex flex-col gap-space-xs hover:shadow-md transition-shadow">
            <div className="w-12 h-12 rounded-xl bg-primary-fixed text-on-primary-fixed flex items-center justify-center">
              <span className="material-symbols-outlined text-[28px]">eco</span>
            </div>
            <h3 className="font-title-md text-title-md text-on-surface font-bold">100% Certified Clean</h3>
            <p className="font-body-md text-body-md text-on-surface-variant">
              Grown without toxic synthetic pesticides or harmful chemical fertilizers.
            </p>
          </div>

          <div className="bg-surface-container-lowest p-space-md rounded-2xl shadow-xs border border-surface-container flex flex-col gap-space-xs hover:shadow-md transition-shadow">
            <div className="w-12 h-12 rounded-xl bg-secondary-container text-on-secondary-container flex items-center justify-center">
              <span className="material-symbols-outlined text-[28px]">speed</span>
            </div>
            <h3 className="font-title-md text-title-md text-on-surface font-bold">Harvest to Door</h3>
            <p className="font-body-md text-body-md text-on-surface-variant">
              Picked at sunrise and dispatched through active cold-chain fulfillment hubs.
            </p>
          </div>

          <div className="bg-surface-container-lowest p-space-md rounded-2xl shadow-xs border border-surface-container flex flex-col gap-space-xs hover:shadow-md transition-shadow">
            <div className="w-12 h-12 rounded-xl bg-surface-container-high text-primary flex items-center justify-center">
              <span className="material-symbols-outlined text-[28px]">compost</span>
            </div>
            <h3 className="font-title-md text-title-md text-on-surface font-bold">Plastic-Free Pack</h3>
            <p className="font-body-md text-body-md text-on-surface-variant">
              Sealed in biodegradable craft packaging with tamper-evident hygiene seals.
            </p>
          </div>

          <div className="bg-surface-container-lowest p-space-md rounded-2xl shadow-xs border border-surface-container flex flex-col gap-space-xs hover:shadow-md transition-shadow">
            <div className="w-12 h-12 rounded-xl bg-tertiary-fixed text-on-tertiary-fixed flex items-center justify-center">
              <span className="material-symbols-outlined text-[28px]">autorenew</span>
            </div>
            <h3 className="font-title-md text-title-md text-on-surface font-bold">Instant Replacement</h3>
            <p className="font-body-md text-body-md text-on-surface-variant">
              If anything is not completely fresh, get an instant replacement or refund with zero questions asked.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
