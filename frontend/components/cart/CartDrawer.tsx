'use client';

import React, { useRef, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCart } from '../../context/CartContext';
import { useLocation } from '../../context/LocationContext';

export const CartDrawer: React.FC = () => {
  const router = useRouter();
  const { isLocationSelected, openLocationModal } = useLocation();
  const drawerRef = useRef<HTMLDivElement>(null);

  const {
    items,
    itemCount,
    subtotal,
    isCartDrawerOpen,
    closeCartDrawer,
    updateQuantity,
    removeFromCart,
  } = useCart();

  // Close on Escape key
  useEffect(() => {
    if (!isCartDrawerOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeCartDrawer();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isCartDrawerOpen, closeCartDrawer]);

  // Lock body scroll when drawer is open
  useEffect(() => {
    if (isCartDrawerOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isCartDrawerOpen]);

  if (!isCartDrawerOpen) return null;

  const freeDeliveryThreshold = 500;
  const progressPercent = Math.min(100, Math.round((subtotal / freeDeliveryThreshold) * 100));
  const remainingForFree = Math.max(0, freeDeliveryThreshold - subtotal);

  // Click outside drawer panel closes cart
  const handleOverlayClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (drawerRef.current && !drawerRef.current.contains(e.target as Node)) {
      closeCartDrawer();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-hidden"
      onClick={handleOverlayClick}
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-drawer-title"
    >
      {/* Semi-transparent Dimmed Backdrop */}
      <div
        onClick={closeCartDrawer}
        className="fixed inset-0 bg-black/55 backdrop-blur-xs transition-opacity animate-in fade-in cursor-pointer"
        aria-hidden="true"
      />

      {/* Slide-over Container: full-width on mobile (w-full), max-w-md on tablet/desktop */}
      <div className="fixed inset-y-0 right-0 w-full sm:max-w-md flex pointer-events-none">
        <div
          ref={drawerRef}
          onClick={(e) => e.stopPropagation()}
          className="w-full h-full bg-surface-container-lowest shadow-2xl flex flex-col pointer-events-auto animate-in slide-in-from-right duration-300 border-l border-surface-container overflow-hidden"
        >
          {/* Header */}
          <div className="px-4 sm:px-6 py-4 bg-primary text-on-primary flex items-center justify-between shadow-xs shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="material-symbols-outlined text-[24px] shrink-0">shopping_bag</span>
              <h2 id="cart-drawer-title" className="font-headline text-base sm:text-lg font-bold truncate">
                My Cart
              </h2>
              <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-secondary-container text-on-secondary-container shrink-0">
                {itemCount} {itemCount === 1 ? 'item' : 'items'}
              </span>
            </div>
            <button
              type="button"
              onClick={closeCartDrawer}
              aria-label="Close cart"
              className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-on-primary flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <span className="material-symbols-outlined text-[22px]">close</span>
            </button>
          </div>

          {/* Free Delivery Bar */}
          <div className="bg-surface-container-low border-b border-surface-container p-3 sm:p-3.5 px-4 sm:px-6 shrink-0">
            <div className="flex items-center justify-between text-xs font-semibold text-on-surface mb-1.5">
              <span className="flex items-center gap-1 text-secondary font-bold truncate pr-2">
                <span className="material-symbols-outlined text-[16px] shrink-0">local_shipping</span>
                <span className="truncate">
                  {remainingForFree > 0
                    ? `Add ₹${remainingForFree.toFixed(0)} more for FREE Delivery!`
                    : '🎉 You qualified for FREE Delivery!'}
                </span>
              </span>
              <span className="font-bold text-primary shrink-0">{progressPercent}%</span>
            </div>
            <div className="w-full h-2 bg-surface-container-high rounded-full overflow-hidden">
              <div
                className="h-full bg-secondary rounded-full transition-all duration-500"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          {/* Cart Item List */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 divide-y divide-surface-container/70">
            {items.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 text-on-surface-variant">
                <div className="w-20 h-20 rounded-full bg-surface-container-low flex items-center justify-center mb-4 text-outline">
                  <span className="material-symbols-outlined text-[36px]">remove_shopping_cart</span>
                </div>
                <h3 className="font-headline text-base sm:text-lg text-on-surface font-bold">
                  Your cart is empty
                </h3>
                <p className="font-body text-xs sm:text-sm text-on-surface-variant mt-1 max-w-xs">
                  Fresh vegetables, dairy, farm fruits, and daily staples are waiting for you.
                </p>
                <button
                  type="button"
                  onClick={closeCartDrawer}
                  className="mt-6 px-6 py-2.5 rounded-xl bg-primary hover:bg-primary-container text-on-primary font-bold text-xs sm:text-sm transition shadow-sm cursor-pointer"
                >
                  Start Shopping
                </button>
              </div>
            ) : (
              items.map(({ product, quantity }) => (
                <div key={product._id} className="py-3.5 sm:py-4 flex gap-3 sm:gap-4 items-center">
                  <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl bg-surface-container-low shrink-0 overflow-hidden flex items-center justify-center border border-surface-container">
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
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="text-xs sm:text-sm text-on-surface font-bold truncate">
                      {product.name}
                    </h4>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <p className="text-[11px] sm:text-xs text-on-surface-variant">{product.unit}</p>
                      {product.campaign && (
                        <span
                          className="text-[9.5px] font-bold px-1.5 py-0.2 rounded"
                          style={{
                            backgroundColor: `${product.campaign.badgeColor || '#005429'}18`,
                            color: product.campaign.badgeColor || '#005429',
                          }}
                        >
                          {product.campaign.badgeText}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center justify-between mt-2 gap-2">
                      <span className="text-xs sm:text-sm text-primary font-black">
                        ₹{product.sellingPrice * quantity}
                      </span>
                      <div className="flex items-center bg-surface-container-low rounded-lg p-0.5 border border-surface-container">
                        <button
                          type="button"
                          onClick={() => updateQuantity(product._id, quantity - 1)}
                          aria-label={`Decrease ${product.name} quantity`}
                          className="w-6 h-6 rounded bg-surface-container-lowest flex items-center justify-center text-on-surface hover:bg-primary hover:text-on-primary transition cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[14px]">remove</span>
                        </button>
                        <span className="w-7 text-center font-bold text-xs">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(product._id, quantity + 1)}
                          aria-label={`Increase ${product.name} quantity`}
                          className="w-6 h-6 rounded bg-surface-container-lowest flex items-center justify-center text-on-surface hover:bg-primary hover:text-on-primary transition cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[14px]">add</span>
                        </button>
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeFromCart(product._id)}
                    aria-label={`Remove ${product.name} from cart`}
                    className="text-outline hover:text-error p-1.5 rounded-lg hover:bg-error-container/20 transition cursor-pointer shrink-0"
                  >
                    <span className="material-symbols-outlined text-[18px]">delete</span>
                  </button>
                </div>
              ))
            )}
          </div>

          {/* Footer & Checkout Callout */}
          {items.length > 0 && (
            <div className="p-4 sm:p-6 bg-surface-container-low border-t border-surface-container flex flex-col gap-3 shrink-0 pb-[max(env(safe-area-inset-bottom),16px)]">
              <div className="flex items-center justify-between text-xs sm:text-sm">
                <span className="text-on-surface-variant font-medium">Subtotal</span>
                <span className="text-base sm:text-lg text-primary font-black">
                  ₹{subtotal.toFixed(0)}
                </span>
              </div>
              <div className="flex gap-2">
                <Link
                  href="/cart"
                  onClick={closeCartDrawer}
                  className="flex-1 py-2.5 sm:py-3 px-3 sm:px-4 rounded-xl bg-surface-container-lowest text-primary hover:bg-surface-container font-bold text-xs sm:text-sm text-center border border-surface-container transition shadow-2xs"
                >
                  View Cart
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    closeCartDrawer();
                    if (!isLocationSelected) {
                      openLocationModal();
                    } else {
                      router.push('/checkout');
                    }
                  }}
                  className="flex-1 py-2.5 sm:py-3 px-3 sm:px-4 rounded-xl bg-primary hover:bg-primary-container text-on-primary font-bold text-xs sm:text-sm text-center shadow-md transition cursor-pointer active:scale-98"
                >
                  Checkout
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
