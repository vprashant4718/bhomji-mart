'use client';

import React from 'react';
import Link from 'next/link';
import { Product } from '../../lib/types';
import { useCart } from '../../context/CartContext';
import { optimizeImageUrl } from '../../lib/image';

interface ProductCardProps {
  product: Product;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const { addToCart, updateQuantity, getItemQuantity } = useCart();
  const quantity = getItemQuantity(product._id);

  const discountPercent =
    product.mrp > product.sellingPrice
      ? Math.round(((product.mrp - product.sellingPrice) / product.mrp) * 100)
      : 0;

  const isOutOfStock = product.stockQuantity <= 0;

  return (
    <div className="flex flex-col justify-between rounded-xl bg-surface-container-lowest p-space-sm sm:p-space-md shadow-sm hover:shadow-md transition-all duration-200 group border border-surface-container/60 hover:border-surface-container-high">
      <div>
        {/* Thumbnail & Badges */}
        <Link
          href={`/products/${product.slug}`}
          className="relative w-full aspect-square bg-surface-container-low rounded-lg overflow-hidden flex items-center justify-center mb-space-sm block cursor-pointer"
        >
          {discountPercent > 0 && (
            <span className="absolute top-1.5 left-1.5 sm:top-2 sm:left-2 z-10 bg-secondary-container text-on-secondary-container text-[10px] sm:text-xs font-bold px-1.5 sm:px-2 py-0.5 rounded-md shadow-xs leading-none pointer-events-none">
              {discountPercent}% OFF
            </span>
          )}

          {product.campaign?.badgeText ? (
            <div className="absolute bottom-1.5 inset-x-1 sm:bottom-2 sm:inset-x-2 z-10 flex justify-center pointer-events-none">
              <span
                style={{ backgroundColor: product.campaign.badgeColor || '#14532d' }}
                className="text-white font-bold text-[8.5px] sm:text-[10px] px-1.5 sm:px-2 py-0.5 rounded-full shadow-xs truncate max-w-[95%] uppercase tracking-tight leading-tight"
              >
                {product.campaign.badgeText}
              </span>
            </div>
          ) : product.isPopular ? (
            <div className="absolute bottom-1.5 inset-x-1 sm:bottom-2 sm:inset-x-2 z-10 flex justify-center pointer-events-none">
              <span className="bg-primary text-on-primary text-[8.5px] sm:text-[10px] px-1.5 sm:px-2 py-0.5 rounded-full font-bold shadow-xs truncate max-w-[95%] leading-tight">
                Farm Fresh
              </span>
            </div>
          ) : null}

          <img
            src={optimizeImageUrl(
              product.images?.[0] ||
                'https://images.unsplash.com/photo-1542838132-92c53300491e?w=400',
              400,
              75
            )}
            alt={product.name}
            width={300}
            height={300}
            loading="lazy"
            decoding="async"
            className="w-4/5 h-4/5 object-contain group-hover:scale-105 transition-transform duration-300"
            onError={(e) => {
              (e.target as HTMLImageElement).src =
                'https://images.unsplash.com/photo-1542838132-92c53300491e?w=400&auto=format&fit=crop&q=75';
            }}
          />
        </Link>

        {/* Category / Unit Pill */}
        <div className="flex items-center gap-1 mb-1">
          <span className="inline-block bg-surface-container px-1.5 py-0.5 rounded text-on-surface-variant text-[10px] sm:text-xs font-medium">
            {product.unit || '1 unit'}
          </span>
          {product.category?.name && (
            <span className="text-[10px] sm:text-[11px] font-medium text-on-surface-variant/75 truncate">
              • {product.category.name}
            </span>
          )}
        </div>

        {/* Product Title */}
        <Link
          href={`/products/${product.slug}`}
          className="font-headline text-xs sm:text-sm md:text-base text-on-surface font-semibold line-clamp-2 leading-tight hover:text-primary transition-colors block"
        >
          {product.name}
        </Link>
      </div>

      {/* Price & Action Row */}
      <div className="mt-2.5 sm:mt-space-md pt-1.5 sm:pt-space-xs flex items-center justify-between gap-1.5 border-t border-surface-container-low">
        <div className="flex flex-col min-w-0">
          <div className="flex items-baseline gap-1">
            <span className="text-sm sm:text-base md:text-price-display text-on-surface font-bold">
              ₹{product.sellingPrice}
            </span>
            {product.mrp > product.sellingPrice && (
              <span className="text-[10px] sm:text-xs text-on-surface-variant line-through">
                ₹{product.mrp}
              </span>
            )}
          </div>
          {isOutOfStock ? (
            <span className="text-[9px] sm:text-[10px] font-bold text-error uppercase tracking-wider">
              Out of stock
            </span>
          ) : (
            <span className="text-[9px] sm:text-[11px] text-on-surface-variant truncate">
              {product.stockQuantity <= 5 ? `Only ${product.stockQuantity} left` : 'Fresh harvest'}
            </span>
          )}
        </div>

        {/* Stepper or Add to cart button */}
        {isOutOfStock ? (
          <button
            disabled
            className="bg-surface-container text-outline px-2.5 py-1 sm:py-1.5 rounded-lg text-xs cursor-not-allowed font-medium shrink-0"
          >
            Sold Out
          </button>
        ) : quantity > 0 ? (
          <div className="flex items-center bg-primary text-on-primary rounded-lg shadow-sm px-1 py-1 font-label-md text-xs sm:text-sm shrink-0">
            <button
              type="button"
              aria-label="Decrease quantity"
              onClick={() => updateQuantity(product._id, quantity - 1)}
              className="w-5 h-5 sm:w-6 sm:h-6 flex items-center justify-center hover:bg-primary-container rounded transition-colors"
            >
              <span className="material-symbols-outlined text-[14px] sm:text-[16px]">remove</span>
            </button>
            <span className="px-1.5 sm:px-2 font-bold min-w-[16px] text-center text-xs sm:text-sm">{quantity}</span>
            <button
              type="button"
              aria-label="Increase quantity"
              onClick={() => updateQuantity(product._id, quantity + 1)}
              className="w-5 h-5 sm:w-6 sm:h-6 flex items-center justify-center hover:bg-primary-container rounded transition-colors"
            >
              <span className="material-symbols-outlined text-[14px] sm:text-[16px]">add</span>
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => addToCart(product, 1)}
            className="cart-action-btn flex items-center justify-center gap-1 bg-surface-container-lowest text-primary hover:bg-primary hover:text-on-primary px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg border border-primary/20 shadow-xs text-xs sm:text-sm font-bold transition-all active:scale-95 shrink-0"
          >
            <span className="material-symbols-outlined text-[14px] sm:text-[16px]">add</span>
            <span>Add</span>
          </button>
        )}
      </div>
    </div>
  );
};
