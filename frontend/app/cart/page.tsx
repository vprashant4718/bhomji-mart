'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { useLocation } from '../../context/LocationContext';
import { api } from '../../lib/api';

export default function CartPage() {
  const router = useRouter();
  const { items, itemCount, subtotal, updateQuantity, removeFromCart, clearCart, addToCart } = useCart();
  const { user } = useAuth();
  const { isLocationSelected, location, openLocationModal } = useLocation();

  const [pincode, setPincode] = useState(location?.pincode || '');
  const [pincodeMessage, setPincodeMessage] = useState<string | null>(null);
  const [isServiceable, setIsServiceable] = useState<boolean | null>(
    isLocationSelected && location ? location.isServiceable : null
  );
  const [isCheckingPincode, setIsCheckingPincode] = useState(false);
  const [showInstructions, setShowInstructions] = useState(false);
  const [instructionText, setInstructionText] = useState('');

  const [freeDeliveryThreshold, setFreeDeliveryThreshold] = useState(500);
  const [deliveryCharge, setDeliveryCharge] = useState(25);
  const [couponCode, setCouponCode] = useState('');
  const [couponError, setCouponError] = useState<string | null>(null);
  const [isApplyingCoupon, setIsApplyingCoupon] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discountAmount: number } | null>(null);

  useEffect(() => {
    if (location?.pincode) {
      setPincode(location.pincode);
      setIsServiceable(location.isServiceable);
    }
  }, [location]);

  useEffect(() => {
    api.getSettings()
      .then((res) => {
        if (res.success && res.settings) {
          if (typeof res.settings.freeDeliveryThreshold === 'number') {
            setFreeDeliveryThreshold(res.settings.freeDeliveryThreshold);
          }
          if (typeof res.settings.deliveryCharge === 'number') {
            setDeliveryCharge(res.settings.deliveryCharge);
          }
        }
      })
      .catch(() => {});
  }, []);

  const deliveryFee = subtotal >= freeDeliveryThreshold ? 0 : deliveryCharge;
  const packagingFee = 0;
  const couponDiscount = appliedCoupon ? appliedCoupon.discountAmount : 0;
  const total = Math.max(0, subtotal - couponDiscount + deliveryFee);
  const remainingForFree = Math.max(0, freeDeliveryThreshold - subtotal);
  const progressPercent = Math.min(100, Math.round((subtotal / freeDeliveryThreshold) * 100));

  const handleApplyCoupon = async () => {
    const code = couponCode.trim().toUpperCase();
    if (!code) {
      setCouponError('Please enter a coupon code');
      return;
    }
    setIsApplyingCoupon(true);
    setCouponError(null);
    try {
      const res = await api.validateCoupon(code, subtotal);
      if (res.success && res.coupon) {
        setAppliedCoupon({
          code: res.coupon.code,
          discountAmount: res.discountAmount || 0,
        });
        try {
          sessionStorage.setItem('bm_applied_coupon', res.coupon.code);
        } catch {}
      } else {
        setCouponError(res.message || 'Invalid coupon code');
      }
    } catch (err: any) {
      setCouponError(err.message || 'Failed to apply coupon');
    } finally {
      setIsApplyingCoupon(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponCode('');
    setCouponError(null);
    try {
      sessionStorage.removeItem('bm_applied_coupon');
    } catch {}
  };

  const handleCheckPincode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(pincode)) {
      setPincodeMessage('Please enter a valid 6-digit pincode');
      setIsServiceable(false);
      return;
    }
    setIsCheckingPincode(true);
    try {
      const res = await api.validatePincode(pincode);
      setIsServiceable(res.isServiceable);
      setPincodeMessage(res.message);
    } catch {
      setIsServiceable(false);
      setPincodeMessage('Failed to verify delivery pincode.');
    } finally {
      setIsCheckingPincode(false);
    }
  };

  const handleProceedToCheckout = () => {
    if (!user) {
      router.push('/login?redirect=/checkout');
      return;
    }
    if (!isLocationSelected) {
      openLocationModal();
      return;
    }
    router.push('/checkout');
  };

  if (items.length === 0) {
    return (
      <div className="w-full max-w-4xl mx-auto px-4 sm:px-8 py-20 text-center">
        <div className="bg-surface-container-lowest p-12 rounded-3xl border border-surface-container shadow-xs">
          <div className="w-20 h-20 rounded-full bg-surface-container-low flex items-center justify-center text-outline mx-auto mb-4">
            <span className="material-symbols-outlined text-[40px]">remove_shopping_cart</span>
          </div>
          <h2 className="font-headline-lg text-headline-lg text-on-surface font-bold">Your Cart is Empty</h2>
          <p className="font-body-md text-body-md text-on-surface-variant max-w-md mx-auto mt-2 mb-6">
            Looks like you haven&apos;t added any farm-fresh groceries yet. Handpicked local harvests are ready for dispatch!
          </p>
          <Link
            href="/products"
            className="inline-flex items-center gap-2 px-8 py-3.5 rounded-xl bg-primary hover:bg-primary-container text-on-primary font-label-lg text-label-lg font-bold transition-all shadow-md active:scale-95"
          >
            <span>Explore Fresh Groceries</span>
            <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-8 py-space-sm space-y-space-md">
      {/* 1. TOP STEPPER NAVIGATION */}
      <div className="w-full flex flex-col md:flex-row items-center justify-between gap-space-md py-space-xs">
        <nav aria-label="Checkout Progress" className="flex items-center gap-space-xs text-body-sm font-body-sm overflow-x-auto py-1">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary text-on-primary font-label-md text-label-md font-bold">
            <span className="w-4 h-4 rounded-full bg-secondary text-primary font-bold flex items-center justify-center text-[10px]">
              1
            </span>
            <span>Cart</span>
          </div>
          <span className="material-symbols-outlined text-outline-variant text-[16px]">chevron_right</span>
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-on-surface-variant font-label-md text-label-md">
            <span className="w-4 h-4 rounded-full bg-surface-container-high text-on-surface-variant flex items-center justify-center text-[10px]">
              2
            </span>
            <span>Address</span>
          </div>
          <span className="material-symbols-outlined text-outline-variant text-[16px]">chevron_right</span>
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-on-surface-variant font-label-md text-label-md">
            <span className="w-4 h-4 rounded-full bg-surface-container-high text-on-surface-variant flex items-center justify-center text-[10px]">
              3
            </span>
            <span>Payment</span>
          </div>
          <span className="material-symbols-outlined text-outline-variant text-[16px]">chevron_right</span>
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-on-surface-variant font-label-md text-label-md">
            <span className="w-4 h-4 rounded-full bg-surface-container-high text-on-surface-variant flex items-center justify-center text-[10px]">
              4
            </span>
            <span>Confirmation</span>
          </div>
        </nav>

        {/* Clear Cart action */}
        <button
          onClick={clearCart}
          className="text-error font-label-sm text-label-sm hover:underline flex items-center gap-1 font-bold"
        >
          <span className="material-symbols-outlined text-[16px]">delete_sweep</span>
          <span>Clear Cart</span>
        </button>
      </div>

      {/* 2. PAGE TITLE & DISPATCH METRICS */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-space-md">
        <div>
          <div className="flex items-center gap-space-sm">
            <h1 className="font-headline-lg text-headline-lg text-primary tracking-tight font-bold">
              Your Cart
            </h1>
            <span className="bg-surface-container-high text-on-surface font-label-md text-label-md px-3 py-0.5 rounded-full font-bold">
              {itemCount} {itemCount === 1 ? 'item' : 'items'}
            </span>
          </div>
          <p className="font-body-md text-body-md text-on-surface-variant">
            Review your farm-fresh selections before instant dispatch
          </p>
        </div>

        {/* Delivery Slot & Address Badge */}
        <div className="flex flex-wrap items-center gap-space-sm">
          <div
            onClick={openLocationModal}
            className="flex items-center gap-space-xs bg-surface-container-lowest px-space-md py-2 rounded-xl shadow-xs border border-surface-container cursor-pointer hover:border-primary transition-colors"
            title="Click to change delivery address"
          >
            <span className="material-symbols-outlined text-secondary text-[20px]">near_me</span>
            <div className="flex flex-col">
              <span className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">
                Delivering to
              </span>
              <span className="font-label-md text-label-md text-on-surface truncate max-w-[200px] font-bold">
                {location?.area || location?.locality || (pincode ? `Local Hub (${pincode})` : 'Select Location')}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-space-xs bg-secondary-container/30 px-space-md py-2 rounded-xl text-on-secondary-container border border-secondary/20">
            <span className="material-symbols-outlined text-secondary text-[20px]">electric_bolt</span>
            <div className="flex flex-col">
              <span className="font-label-sm text-label-sm uppercase tracking-wider font-semibold">
                Estimated Window
              </span>
              <span className="font-label-md text-label-md font-bold">Today, within 45 mins</span>
            </div>
          </div>
        </div>
      </div>

      {/* 3. FREE DELIVERY MILESTONE PROGRESS CARD */}
      <div className="w-full bg-surface-container-lowest rounded-2xl p-space-md shadow-xs border border-surface-container flex flex-col md:flex-row items-center justify-between gap-space-md relative overflow-hidden">
        <div className="flex items-center gap-space-md w-full md:w-auto">
          <div className="w-12 h-12 rounded-xl bg-secondary-container/50 flex items-center justify-center shrink-0 text-on-secondary-container">
            <span className="material-symbols-outlined text-[26px]">local_shipping</span>
          </div>
          <div className="flex flex-col flex-grow">
            <div className="flex items-center gap-2">
              <span className="font-headline-sm text-headline-sm text-primary font-bold">
                ₹{subtotal.toFixed(0)}
              </span>
              {remainingForFree === 0 ? (
                <span className="font-label-sm text-label-sm bg-secondary/20 text-on-secondary-container px-2.5 py-0.5 rounded-full font-bold">
                  QUALIFIED
                </span>
              ) : (
                <span className="font-label-sm text-label-sm bg-surface-container-high text-on-surface-variant px-2.5 py-0.5 rounded-full font-semibold">
                  Add ₹{remainingForFree.toFixed(0)} more
                </span>
              )}
            </div>
            <span className="font-body-sm text-body-sm text-on-surface-variant">
              {remainingForFree === 0 ? (
                <>
                  You&apos;ve unlocked <strong className="text-primary font-semibold">FREE express delivery!</strong> Saved ₹40.00
                </>
              ) : (
                `Add ₹${remainingForFree.toFixed(0)} more to unlock free express delivery.`
              )}
            </span>
          </div>
        </div>

        {/* Progress Bar Visualization */}
        <div className="w-full md:w-80 flex flex-col gap-1.5">
          <div className="flex justify-between font-label-sm text-label-sm text-on-surface-variant">
            <span className="font-semibold text-primary">
              ₹{subtotal.toFixed(0)}
            </span>
            <span className="text-primary font-bold">
              {remainingForFree === 0 ? `Target: ₹${freeDeliveryThreshold} (Reached!)` : `Target: ₹${freeDeliveryThreshold}`}
            </span>
          </div>
          <div className="w-full h-2.5 bg-surface-container-high rounded-full overflow-hidden flex">
            <div
              className="bg-secondary h-full rounded-full transition-all duration-700 ease-out"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <div className="flex items-center justify-end gap-1 text-on-secondary-container font-label-sm text-label-sm font-semibold">
            {remainingForFree === 0 && (
              <>
                <span className="material-symbols-outlined text-[14px]">check_circle</span>
                <span>Zero delivery fee applied</span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* 4. MAIN TWO-COLUMN WORKSPACE */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-lg items-start">
        {/* LEFT COLUMN: Cart Items & Additions (8 cols) */}
        <div className="lg:col-span-8 flex flex-col gap-space-md">
          {/* Cart Items Box */}
          <div className="bg-surface-container-lowest rounded-2xl shadow-xs border border-surface-container overflow-hidden divide-y divide-surface-container-high/60">
            {items.map(({ product, quantity }) => (
              <div
                key={product._id}
                className="p-space-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-space-md hover:bg-surface-container-low/40 transition-colors"
              >
                <div className="flex items-center gap-space-md min-w-0">
                  <div className="w-20 h-20 rounded-xl bg-surface-container-low shrink-0 overflow-hidden relative flex items-center justify-center border border-surface-container">
                    <img
                      src={
                        product.images?.[0] ||
                        'https://images.unsplash.com/photo-1542838132-92c53300491e?w=200'
                      }
                      alt={product.name}
                      className="w-full h-full object-contain p-1"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src =
                          'https://images.unsplash.com/photo-1542838132-92c53300491e?w=200';
                      }}
                    />
                    <span className="absolute top-1 left-1 bg-primary text-on-primary text-[9px] font-bold px-1.5 py-0.5 rounded">
                      FARM FRESH
                    </span>
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="font-label-sm text-label-sm text-on-surface-variant">
                      {product.unit} • {product.category?.name || 'Produce'}
                    </span>
                    <Link
                      href={`/products/${product.slug}`}
                      className="font-title-md text-title-md text-on-surface truncate font-semibold hover:text-primary transition-colors"
                    >
                      {product.name}
                    </Link>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="font-price-display text-price-display text-primary font-bold">
                        ₹{product.sellingPrice}
                      </span>
                      {product.mrp > product.sellingPrice && (
                        <>
                          <span className="font-body-sm text-body-sm text-outline line-through">
                            ₹{product.mrp}
                          </span>
                          <span className="font-label-sm text-label-sm text-on-secondary-container bg-secondary/15 px-1.5 py-0.2 rounded font-bold">
                            {Math.round(((product.mrp - product.sellingPrice) / product.mrp) * 100)}% OFF
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Stepper, Total, and Delete */}
                <div className="flex items-center justify-between sm:justify-end gap-space-lg w-full sm:w-auto pt-2 sm:pt-0">
                  {/* Stepper */}
                  <div className="flex items-center bg-surface-container-low rounded-lg p-1 shadow-xs border border-surface-container">
                    <button
                      type="button"
                      aria-label="Decrease quantity"
                      onClick={() => updateQuantity(product._id, quantity - 1)}
                      className="w-8 h-8 rounded-md bg-surface-container-lowest flex items-center justify-center text-on-surface hover:bg-primary hover:text-on-primary transition-colors"
                    >
                      <span className="material-symbols-outlined text-[16px]">remove</span>
                    </button>
                    <span className="w-10 text-center font-label-md text-label-md font-bold text-on-surface">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      aria-label="Increase quantity"
                      onClick={() => updateQuantity(product._id, quantity + 1)}
                      className="w-8 h-8 rounded-md bg-surface-container-lowest flex items-center justify-center text-on-surface hover:bg-primary hover:text-on-primary transition-colors"
                    >
                      <span className="material-symbols-outlined text-[16px]">add</span>
                    </button>
                  </div>

                  {/* Subtotal & Delete */}
                  <div className="flex items-center gap-space-md">
                    <div className="text-right min-w-[70px]">
                      <span className="font-headline-sm text-headline-sm text-primary block font-bold">
                        ₹{product.sellingPrice * quantity}
                      </span>
                    </div>
                    <button
                      type="button"
                      aria-label="Remove item"
                      onClick={() => removeFromCart(product._id)}
                      className="text-on-surface-variant hover:text-error p-2 rounded-lg hover:bg-error-container/20 transition-colors"
                    >
                      <span className="material-symbols-outlined text-[20px]">delete</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* DELIVERY INSTRUCTIONS PREFERENCES */}
          <div className="bg-surface-container-lowest rounded-2xl p-space-md shadow-xs border border-surface-container">
            <div
              className="flex items-center justify-between cursor-pointer"
              onClick={() => setShowInstructions(!showInstructions)}
            >
              <div className="flex items-center gap-space-sm">
                <span className="material-symbols-outlined text-primary text-[22px]">edit_note</span>
                <span className="font-title-md text-title-md text-on-surface font-semibold">
                  Delivery Instructions
                </span>
                <span className="bg-surface-container-high font-label-sm text-label-sm text-on-surface-variant px-2 py-0.5 rounded">
                  Optional
                </span>
              </div>
              <span className="material-symbols-outlined text-on-surface-variant transition-transform duration-200">
                {showInstructions ? 'keyboard_arrow_up' : 'keyboard_arrow_down'}
              </span>
            </div>

            {showInstructions && (
              <div className="mt-space-md pt-space-sm flex flex-col gap-space-sm border-t border-surface-container-low">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  <label className="flex items-center gap-2 p-2.5 rounded-xl bg-surface-container-low hover:bg-surface-container cursor-pointer transition-colors text-xs font-semibold">
                    <input defaultChecked className="accent-primary rounded w-4 h-4" type="checkbox" />
                    <span>Leave at doorstep</span>
                  </label>
                  <label className="flex items-center gap-2 p-2.5 rounded-xl bg-surface-container-low hover:bg-surface-container cursor-pointer transition-colors text-xs font-semibold">
                    <input className="accent-primary rounded w-4 h-4" type="checkbox" />
                    <span>Do not ring bell</span>
                  </label>
                  <label className="flex items-center gap-2 p-2.5 rounded-xl bg-surface-container-low hover:bg-surface-container cursor-pointer transition-colors text-xs font-semibold col-span-2 sm:col-span-1">
                    <input defaultChecked className="accent-primary rounded w-4 h-4" type="checkbox" />
                    <span>Plastic-free crate</span>
                  </label>
                </div>
                <input
                  type="text"
                  value={instructionText}
                  onChange={(e) => setInstructionText(e.target.value)}
                  placeholder="Add specific gate code, building directions or instructions..."
                  className="w-full bg-surface-container-low px-3 py-2.5 rounded-xl text-body-md font-body-md text-on-surface placeholder:text-outline focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary border border-surface-container"
                />
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Sticky Order Summary (4 cols) */}
        <div className="lg:col-span-4 w-full flex flex-col gap-space-md lg:sticky lg:top-36">
          <div className="bg-surface-container-lowest rounded-2xl p-space-lg shadow-xs border border-surface-container flex flex-col gap-space-md">
            <div className="flex items-center justify-between pb-space-sm border-b border-surface-container-low">
              <h2 className="font-headline-sm text-headline-sm text-primary font-bold">Order Summary</h2>
              <span className="font-label-sm text-label-sm text-on-surface-variant bg-surface-container-low px-2 py-0.5 rounded-full font-semibold">
                {itemCount} {itemCount === 1 ? 'item' : 'items'}
              </span>
            </div>

            {/* Price Ledger Breakdown */}
            <div className="flex flex-col gap-3 font-body-md text-body-md text-on-surface-variant">
              <div className="flex justify-between items-center">
                <span>Items Subtotal</span>
                <span className="text-on-surface font-semibold">₹{subtotal.toFixed(0)}</span>
              </div>
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-1">
                  <span>Delivery Charge</span>
                  {deliveryFee === 0 && (
                    <span className="text-[11px] text-on-surface-variant line-through">₹40.00</span>
                  )}
                </div>
                {deliveryFee === 0 ? (
                  <span className="bg-secondary/15 text-on-secondary-container font-label-sm text-label-sm font-bold px-2 py-0.5 rounded">
                    FREE
                  </span>
                ) : (
                  <span className="text-on-surface font-semibold">₹{deliveryFee}</span>
                )}
              </div>
              <div className="flex justify-between items-center">
                <span className="flex items-center gap-1">
                  <span>Packaging &amp; Sanitization</span>
                  <span className="material-symbols-outlined text-[16px] text-outline">eco</span>
                </span>
                <span className="bg-secondary/15 text-on-secondary-container font-label-sm text-label-sm font-bold px-2 py-0.5 rounded">
                  FREE
                </span>
              </div>
            </div>

            {/* Promo Code Input */}
            <div className="bg-surface-container-low/70 p-3 rounded-xl border border-surface-container flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="font-label-md text-xs font-bold text-on-surface flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-primary text-[16px]">local_offer</span>
                  Apply Promo Code
                </span>
                {appliedCoupon && (
                  <button
                    type="button"
                    onClick={handleRemoveCoupon}
                    className="text-[11px] font-bold text-error hover:underline cursor-pointer"
                  >
                    Remove ({appliedCoupon.code})
                  </button>
                )}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                  placeholder="e.g. FRESH20 or WELCOME50"
                  disabled={!!appliedCoupon}
                  className="flex-1 bg-surface-container-lowest border border-outline-variant/40 rounded-lg px-3 py-1.5 text-xs font-semibold text-on-surface outline-none focus:ring-2 focus:ring-primary/30 uppercase"
                />
                <button
                  type="button"
                  disabled={isApplyingCoupon || !couponCode.trim() || !!appliedCoupon}
                  onClick={handleApplyCoupon}
                  className="px-3.5 py-1.5 rounded-lg bg-primary hover:bg-primary-container text-on-primary text-xs font-bold disabled:opacity-40 cursor-pointer transition-colors"
                >
                  {isApplyingCoupon ? '...' : appliedCoupon ? 'APPLIED' : 'APPLY'}
                </button>
              </div>
              {couponError && (
                <p className="text-[11px] text-error font-medium">{couponError}</p>
              )}
              {appliedCoupon && (
                <p className="text-[11px] text-secondary font-bold">
                  Coupon {appliedCoupon.code} applied! You save ₹{appliedCoupon.discountAmount.toFixed(0)}.
                </p>
              )}
            </div>

            {/* Total Bill Callout */}
            <div className="bg-surface-container-low p-space-md rounded-2xl flex flex-col gap-2 border border-surface-container">
              <div className="flex items-baseline justify-between">
                <span className="font-headline-sm text-headline-sm text-primary font-bold">To Pay</span>
                <div className="text-right">
                  <span className="font-display-lg text-display-lg-mobile md:text-display-lg text-primary font-bold">
                    ₹{total.toFixed(0)}
                  </span>
                  <span className="block font-body-sm text-body-sm text-on-surface-variant">
                    Inclusive of all taxes
                  </span>
                </div>
              </div>
              {subtotal >= freeDeliveryThreshold && (
                <div className="w-full bg-secondary/15 rounded-lg py-1.5 px-3 flex items-center justify-between text-on-secondary-container font-label-sm text-label-sm font-bold">
                  <span className="flex items-center gap-1">
                    <span className="material-symbols-outlined text-[16px]">savings</span>
                    <span>Free Delivery Savings</span>
                  </span>
                  <strong>₹40.00 saved</strong>
                </div>
              )}
            </div>

            {/* Primary Checkout CTA */}
            <button
              type="button"
              onClick={handleProceedToCheckout}
              className="w-full py-3.5 px-space-md rounded-xl bg-primary hover:bg-primary-container text-on-primary font-label-lg text-label-lg font-bold flex items-center justify-center gap-space-sm shadow-md transition-all active:scale-[0.98] group"
            >
              <span>Proceed to Checkout</span>
              <span className="material-symbols-outlined text-[20px] group-hover:translate-x-1 transition-transform">
                arrow_forward
              </span>
            </button>

            {/* Reassurance & Trust Badges */}
            <div className="flex flex-col gap-2 pt-space-xs text-on-surface-variant font-body-sm text-body-sm border-t border-surface-container-low">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-secondary text-[18px]">verified_user</span>
                <span>100% Freshness or instant replacement</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-secondary text-[18px]">schedule</span>
                <span>Guaranteed delivery within 45 minutes</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-secondary text-[18px]">contactless</span>
                <span>UPI, Cards, NetBanking &amp; COD accepted</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
