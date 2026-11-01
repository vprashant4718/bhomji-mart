'use client';

import React from 'react';
import Link from 'next/link';
import { Product } from '../../lib/types';
import { useCart } from '../../context/CartContext';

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
            <span className="absolute top-2 left-2 z-10 bg-secondary-container text-on-secondary-container font-label-sm text-label-sm px-2 py-0.5 rounded-md font-bold shadow-xs">
              {discountPercent}% OFF
            </span>
          )}

          {product.campaign?.badgeText ? (
            <span
              style={{ backgroundColor: product.campaign.badgeColor || '#14532d' }}
              className="absolute top-2 right-2 z-10 text-white font-extrabold text-[10px] sm:text-[11px] px-2.5 py-0.5 rounded-full shadow-xs tracking-wider uppercase"
            >
              {product.campaign.badgeText}
            </span>
          ) : product.isPopular ? (
            <span className="absolute top-2 right-2 z-10 bg-primary text-on-primary font-label-sm text-label-sm px-2 py-0.5 rounded-full font-bold shadow-xs">
              Farm Fresh
            </span>
          ) : null}

          <img
            src={
              product.images?.[0] ||
              'https://images.unsplash.com/photo-1542838132-92c53300491e?w=500'
            }
            alt={product.name}
            className="w-4/5 h-4/5 object-contain group-hover:scale-105 transition-transform duration-300"
            loading="lazy"
          />
        </Link>

        {/* Category / Unit Pill */}
        <div className="flex items-center gap-1.5 mb-1">
          <span className="inline-block bg-surface-container px-2 py-0.5 rounded text-on-surface-variant font-label-sm text-label-sm">
            {product.unit || '1 unit'}
          </span>
          {product.category?.name && (
            <span className="text-[11px] font-medium text-on-surface-variant/75 truncate">
              • {product.category.name}
            </span>
          )}
        </div>

        {/* Product Title */}
        <Link
          href={`/products/${product.slug}`}
          className="font-title-md text-title-md text-on-surface font-semibold line-clamp-2 leading-snug hover:text-primary transition-colors block"
        >
          {product.name}
        </Link>
      </div>

      {/* Price & Action Row */}
      <div className="mt-space-md pt-space-xs flex items-center justify-between gap-2 border-t border-surface-container-low">
        <div className="flex flex-col">
          <div className="flex items-baseline gap-1.5">
            <span className="font-price-display text-price-display text-on-surface font-bold">
              ₹{product.sellingPrice}
            </span>
            {product.mrp > product.sellingPrice && (
              <span className="font-body-sm text-body-sm text-outline line-through">
                ₹{product.mrp}
              </span>
            )}
          </div>
          {isOutOfStock ? (
            <span className="text-[10px] font-bold text-error uppercase tracking-wider">
              Out of stock
            </span>
          ) : (
            <span className="font-body-sm text-body-sm text-on-surface-variant text-[11px]">
              {product.stockQuantity <= 5 ? `Only ${product.stockQuantity} left` : 'Fresh harvest'}
            </span>
          )}
        </div>

        {/* Stepper or Add to cart button */}
        {isOutOfStock ? (
          <button
            disabled
            className="bg-surface-container text-outline px-3 py-1.5 rounded-lg font-label-sm text-label-sm cursor-not-allowed font-medium"
          >
            Sold Out
          </button>
        ) : quantity > 0 ? (
          <div className="flex items-center bg-primary text-on-primary rounded-lg shadow-sm px-1 py-1 font-label-md text-label-md">
            <button
              type="button"
              aria-label="Decrease quantity"
              onClick={() => updateQuantity(product._id, quantity - 1)}
              className="w-6 h-6 flex items-center justify-center hover:bg-primary-container rounded transition-colors"
            >
              <span className="material-symbols-outlined text-[16px]">remove</span>
            </button>
            <span className="px-2 font-bold min-w-[20px] text-center">{quantity}</span>
            <button
              type="button"
              aria-label="Increase quantity"
              onClick={() => updateQuantity(product._id, quantity + 1)}
              className="w-6 h-6 flex items-center justify-center hover:bg-primary-container rounded transition-colors"
            >
              <span className="material-symbols-outlined text-[16px]">add</span>
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => addToCart(product, 1)}
            className="cart-action-btn flex items-center justify-center gap-1 bg-surface-container-lowest text-primary hover:bg-primary hover:text-on-primary px-3 py-1.5 rounded-lg border border-primary/20 shadow-xs font-label-md text-label-md font-bold transition-all active:scale-95"
          >
            <span className="material-symbols-outlined text-[16px]">add</span>
            <span>Add</span>
          </button>
        )}
      </div>
    </div>
  );
};
