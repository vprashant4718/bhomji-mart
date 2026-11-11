'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCart } from '../../context/CartContext';
import { useLocation } from '../../context/LocationContext';

export const CartDrawer: React.FC = () => {
  const router = useRouter();
  const { isLocationSelected, openLocationModal } = useLocation();
  const {
    items,
    itemCount,
    subtotal,
    isCartDrawerOpen,
    closeCartDrawer,
    updateQuantity,
    removeFromCart,
  } = useCart();

  if (!isCartDrawerOpen) return null;

  const freeDeliveryThreshold = 500;
  const progressPercent = Math.min(100, Math.round((subtotal / freeDeliveryThreshold) * 100));
  const remainingForFree = Math.max(0, freeDeliveryThreshold - subtotal);

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div
        onClick={closeCartDrawer}
        className="absolute inset-0 bg-on-surface/50 backdrop-blur-xs transition-opacity animate-in fade-in"
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-surface-container-lowest shadow-2xl flex flex-col animate-in slide-in-from-right duration-300 border-l border-surface-container">
          {/* Header */}
          <div className="px-6 py-5 bg-primary text-on-primary flex items-center justify-between shadow-xs">
            <div className="flex items-center gap-2.5">
              <span className="material-symbols-outlined text-[24px]">shopping_bag</span>
              <h2 className="font-headline-sm text-headline-sm text-on-primary font-bold">My Cart</h2>
              <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-secondary-container text-on-secondary-container">
                {itemCount} {itemCount === 1 ? 'item' : 'items'}
              </span>
            </div>
            <button
              onClick={closeCartDrawer}
              className="text-on-primary/80 hover:text-on-primary p-1 rounded-lg hover:bg-primary-container transition-colors"
            >
              <span className="material-symbols-outlined text-[22px]">close</span>
            </button>
          </div>

          {/* Free Delivery Bar */}
          <div className="bg-surface-container-low border-b border-surface-container p-3.5 px-6">
            <div className="flex items-center justify-between text-xs font-semibold text-on-surface mb-1.5">
              <span className="flex items-center gap-1 text-secondary font-bold">
                <span className="material-symbols-outlined text-[16px]">local_shipping</span>
                {remainingForFree > 0
                  ? `Add ₹${remainingForFree.toFixed(0)} more for FREE Delivery!`
                  : '🎉 You qualified for FREE Delivery!'}
              </span>
              <span className="font-bold text-primary">{progressPercent}%</span>
            </div>
            <div className="w-full h-2 bg-surface-container-high rounded-full overflow-hidden">
              <div
                className="h-full bg-secondary rounded-full transition-all duration-500"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          {/* Cart Item List */}
          <div className="flex-1 overflow-y-auto p-6 divide-y divide-surface-container-high/60">
            {items.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 text-on-surface-variant">
                <div className="w-20 h-20 rounded-full bg-surface-container-low flex items-center justify-center mb-4 text-outline">
                  <span className="material-symbols-outlined text-[36px]">remove_shopping_cart</span>
                </div>
                <h3 className="font-headline-sm text-headline-sm text-on-surface font-bold">Your cart is empty</h3>
                <p className="font-body-sm text-body-sm text-on-surface-variant mt-1 max-w-xs">
                  Fresh vegetables, dairy, farm fruits, and daily staples are waiting for you.
                </p>
                <button
                  onClick={closeCartDrawer}
                  className="mt-6 px-6 py-2.5 rounded-xl bg-primary hover:bg-primary-container text-on-primary font-label-md text-label-md font-bold transition shadow-sm"
                >
                  Start Shopping
                </button>
              </div>
            ) : (
              items.map(({ product, quantity }) => (
                <div key={product._id} className="py-4 flex gap-4 items-center">
                  <div className="w-16 h-16 rounded-xl bg-surface-container-low shrink-0 overflow-hidden flex items-center justify-center border border-surface-container">
                    <img
                      src={
                        product.images?.[0] ||
                        'https://images.unsplash.com/photo-1542838132-92c53300491e?w=200'
                      }
                      alt={product.name}
                      className="w-full h-full object-contain p-1"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-title-md text-title-md text-on-surface font-semibold truncate">
                      {product.name}
                    </h4>
                    <div className="flex items-center gap-2 mt-0.5">
                      <p className="font-body-sm text-body-sm text-on-surface-variant">{product.unit}</p>
                      {product.campaign && (
                        <span
                          className="text-[10px] font-bold px-1.5 py-0.2 rounded"
                          style={{
                            backgroundColor: `${product.campaign.badgeColor || '#005429'}18`,
                            color: product.campaign.badgeColor || '#005429',
                          }}
                        >
                          {product.campaign.badgeText}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center justify-between mt-2">
                      <span className="font-price-display text-price-display text-primary font-bold">
                        ₹{product.sellingPrice * quantity}
                      </span>
                      <div className="flex items-center bg-surface-container-low rounded-lg p-1 border border-surface-container">
                        <button
                          type="button"
                          onClick={() => updateQuantity(product._id, quantity - 1)}
                          className="w-6 h-6 rounded bg-surface-container-lowest flex items-center justify-center text-on-surface hover:bg-primary hover:text-on-primary transition"
                        >
                          <span className="material-symbols-outlined text-[14px]">remove</span>
                        </button>
                        <span className="w-8 text-center font-label-sm text-label-sm font-bold">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(product._id, quantity + 1)}
                          className="w-6 h-6 rounded bg-surface-container-lowest flex items-center justify-center text-on-surface hover:bg-primary hover:text-on-primary transition"
                        >
                          <span className="material-symbols-outlined text-[14px]">add</span>
                        </button>
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeFromCart(product._id)}
                    className="text-outline hover:text-error p-1 rounded transition"
                  >
                    <span className="material-symbols-outlined text-[18px]">delete</span>
                  </button>
                </div>
              ))
            )}
          </div>

          {/* Footer & Checkout Callout */}
          {items.length > 0 && (
            <div className="p-6 bg-surface-container-low border-t border-surface-container flex flex-col gap-3">
              <div className="flex items-center justify-between font-label-md text-label-md">
                <span className="text-on-surface-variant">Subtotal</span>
                <span className="font-price-display text-price-display text-primary font-bold">
                  ₹{subtotal.toFixed(0)}
                </span>
              </div>
              <div className="flex gap-2">
                <Link
                  href="/cart"
                  onClick={closeCartDrawer}
                  className="flex-1 py-3 px-4 rounded-xl bg-surface-container-lowest text-primary hover:bg-surface-container font-label-md text-label-md font-bold text-center border border-surface-container transition"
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
                  className="flex-1 py-3 px-4 rounded-xl bg-primary hover:bg-primary-container text-on-primary font-label-md text-label-md font-bold text-center shadow-md transition cursor-pointer"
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
