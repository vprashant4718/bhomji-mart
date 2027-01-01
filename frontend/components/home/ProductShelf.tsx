'use client';

import React from 'react';
import Link from 'next/link';
import { Product } from '../../lib/types';
import { ProductCard } from '../product/ProductCard';

interface ProductShelfProps {
  id?: string;
  badgeText?: string;
  badgeIcon?: string;
  title: string;
  subtitle?: string;
  products: Product[];
  viewAllLink?: string;
  viewAllText?: string;
  maxDisplay?: number;
  highlightTheme?: 'default' | 'amber' | 'emerald' | 'blue';
}

export const ProductShelf: React.FC<ProductShelfProps> = ({
  id,
  badgeText,
  badgeIcon = 'storefront',
  title,
  subtitle,
  products,
  viewAllLink = '/products',
  viewAllText = 'See All',
  maxDisplay = 6,
  highlightTheme = 'default',
}) => {
  if (!products || products.length === 0) {
    return null;
  }

  const displayProducts = products.slice(0, maxDisplay);

  const themeClasses = {
    default: {
      badge: 'text-secondary bg-secondary-container/40 border-secondary-container/60',
      icon: 'text-secondary',
      accent: 'text-secondary',
    },
    amber: {
      badge: 'text-amber-800 bg-amber-500/15 border-amber-500/30',
      icon: 'text-amber-600',
      accent: 'text-amber-700',
    },
    emerald: {
      badge: 'text-emerald-800 bg-emerald-500/15 border-emerald-500/30',
      icon: 'text-emerald-600',
      accent: 'text-emerald-700',
    },
    blue: {
      badge: 'text-sky-800 bg-sky-500/15 border-sky-500/30',
      icon: 'text-sky-600',
      accent: 'text-sky-700',
    },
  }[highlightTheme];

  return (
    <section id={id} className="w-full py-4 sm:py-6 border-b border-surface-container/70 last:border-b-0 animate-in fade-in duration-300">
      {/* Header Bar */}
      <div className="flex items-center justify-between gap-2 mb-3 sm:mb-5">
        <div className="min-w-0">
          {badgeText && (
            <div className="flex items-center gap-1.5 mb-1">
              <span className={`inline-flex items-center gap-1 font-bold text-[10px] sm:text-xs px-2.5 py-0.5 rounded-full border ${themeClasses.badge}`}>
                <span className="material-symbols-outlined text-[13px] sm:text-[14px]">
                  {badgeIcon}
                </span>
                <span>{badgeText}</span>
              </span>
            </div>
          )}
          <h2 className="font-headline text-lg sm:text-2xl lg:text-3xl font-extrabold text-on-surface tracking-tight truncate">
            {title}
          </h2>
          {subtitle && (
            <p className="font-body text-[11px] sm:text-sm text-on-surface-variant line-clamp-1 mt-0.5 max-w-xl">
              {subtitle}
            </p>
          )}
        </div>

        {/* View All CTA */}
        {viewAllLink && (
          <Link
            href={viewAllLink}
            className="inline-flex items-center gap-1 font-bold text-xs sm:text-sm text-secondary hover:text-primary transition-colors group cursor-pointer shrink-0"
          >
            <span>{viewAllText}</span>
            <span className="material-symbols-outlined text-[16px] sm:text-[18px] group-hover:translate-x-1 transition-transform">
              arrow_forward
            </span>
          </Link>
        )}
      </div>

      {/* Product Cards Grid: 2 cols on mobile, 3 on sm, 4 on md, 5 on lg, 6 on xl */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2 sm:gap-4">
        {displayProducts.map((product) => (
          <ProductCard key={product._id} product={product} />
        ))}
      </div>

      {/* Bottom Action Button when more products are available */}
      {products.length > maxDisplay && viewAllLink && (
        <div className="flex justify-center mt-5 sm:mt-8 px-2">
          <Link
            href={viewAllLink}
            className="inline-flex items-center justify-center gap-2 px-5 sm:px-8 py-2.5 sm:py-3 rounded-xl sm:rounded-2xl bg-surface-container-low hover:bg-primary hover:text-on-primary text-primary font-bold text-xs sm:text-sm border border-surface-container hover:border-primary shadow-xs hover:shadow-md transition-all active:scale-[0.98] group cursor-pointer max-w-full"
          >
            <span>{viewAllText ? `${viewAllText} (${products.length})` : `View All ${products.length} Products`}</span>
            <span className="material-symbols-outlined text-[16px] sm:text-[18px] group-hover:translate-x-1.5 transition-transform shrink-0">
              arrow_forward
            </span>
          </Link>
        </div>
      )}
    </section>
  );
};

