'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { Product } from '../../lib/types';
import { ProductCard } from '../product/ProductCard';

interface DealsShelfProps {
  products: Product[];
}

export const DealsShelf: React.FC<DealsShelfProps> = ({ products }) => {
  const [activeFilter, setActiveFilter] = useState<'all' | 'produce' | 'staples' | 'snacks'>('all');

  const filteredProducts = useMemo(() => {
    if (!products || products.length === 0) return [];

    return products.filter((p) => {
      if (activeFilter === 'all') return true;
      const catSlug = (p.category?.slug || '').toLowerCase();
      const catName = (p.category?.name || '').toLowerCase();

      if (activeFilter === 'produce') {
        return catSlug.includes('fruit') || catSlug.includes('veg') || catName.includes('fruit') || catName.includes('veg');
      }
      if (activeFilter === 'staples') {
        return (
          catSlug.includes('atta') ||
          catSlug.includes('rice') ||
          catSlug.includes('dal') ||
          catSlug.includes('oil') ||
          catSlug.includes('dairy') ||
          catName.includes('atta') ||
          catName.includes('staple')
        );
      }
      if (activeFilter === 'snacks') {
        return catSlug.includes('snack') || catSlug.includes('beverage') || catName.includes('snack') || catName.includes('drink');
      }
      return true;
    });
  }, [products, activeFilter]);

  if (!products || products.length === 0) {
    return null;
  }

  const displayProducts = filteredProducts.slice(0, 6);

  return (
    <section id="deals-shelf" className="w-full py-4 sm:py-6 border-b border-surface-container/70 last:border-b-0 animate-in fade-in duration-300">
      {/* Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4 sm:mb-6">
        <div>
          <div className="flex items-center gap-1.5 mb-1">
            <span className="inline-flex items-center gap-1 font-bold text-[10px] sm:text-xs px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-800 border border-emerald-500/30">
              <span className="material-symbols-outlined text-[13px] sm:text-[14px] text-emerald-600">
                bolt
              </span>
              <span>Deals &amp; Savings</span>
            </span>
          </div>
          <h2 className="font-headline text-lg sm:text-2xl lg:text-3xl font-extrabold text-on-surface tracking-tight">
            Deals You Don&apos;t Want to Miss
          </h2>
          <p className="font-body text-[11px] sm:text-sm text-on-surface-variant line-clamp-1 mt-0.5">
            Grab everyday grocery essentials at verified discounted prices and seasonal savings.
          </p>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto pb-1 md:pb-0 scrollbar-none">
          <button
            type="button"
            onClick={() => setActiveFilter('all')}
            className={`px-3 py-1 sm:px-3.5 sm:py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
              activeFilter === 'all'
                ? 'bg-primary text-on-primary shadow-xs'
                : 'bg-surface-container-low text-on-surface hover:bg-surface-container border border-surface-container'
            }`}
          >
            All Deals ({products.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveFilter('produce')}
            className={`px-3 py-1 sm:px-3.5 sm:py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
              activeFilter === 'produce'
                ? 'bg-primary text-on-primary shadow-xs'
                : 'bg-surface-container-low text-on-surface hover:bg-surface-container border border-surface-container'
            }`}
          >
            Fresh Harvest
          </button>
          <button
            type="button"
            onClick={() => setActiveFilter('staples')}
            className={`px-3 py-1 sm:px-3.5 sm:py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
              activeFilter === 'staples'
                ? 'bg-primary text-on-primary shadow-xs'
                : 'bg-surface-container-low text-on-surface hover:bg-surface-container border border-surface-container'
            }`}
          >
            Pantry &amp; Dairy
          </button>
          <button
            type="button"
            onClick={() => setActiveFilter('snacks')}
            className={`px-3 py-1 sm:px-3.5 sm:py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
              activeFilter === 'snacks'
                ? 'bg-primary text-on-primary shadow-xs'
                : 'bg-surface-container-low text-on-surface hover:bg-surface-container border border-surface-container'
            }`}
          >
            Snacks &amp; Sips
          </button>
        </div>
      </div>

      {/* Product Cards Grid */}
      {displayProducts.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2 sm:gap-4">
          {displayProducts.map((product) => (
            <ProductCard key={product._id} product={product} />
          ))}
        </div>
      ) : (
        <div className="py-8 text-center bg-surface-container-lowest rounded-2xl border border-surface-container">
          <p className="text-xs sm:text-sm text-on-surface-variant font-medium">
            No active deals in this filter. Switch to &ldquo;All Deals&rdquo; to view current savings.
          </p>
        </div>
      )}

      {/* View All CTA */}
      <div className="flex justify-center mt-5 sm:mt-8 px-2">
        <Link
          href="/products?isPopular=true"
          className="inline-flex items-center justify-center gap-2 px-5 sm:px-8 py-2.5 sm:py-3 rounded-xl sm:rounded-2xl bg-surface-container-low hover:bg-primary hover:text-on-primary text-primary font-bold text-xs sm:text-sm border border-surface-container hover:border-primary shadow-xs hover:shadow-md transition-all active:scale-[0.98] group cursor-pointer max-w-full"
        >
          <span>Explore All Discounted Groceries</span>
          <span className="material-symbols-outlined text-[16px] sm:text-[18px] group-hover:translate-x-1.5 transition-transform shrink-0">
            arrow_forward
          </span>
        </Link>
      </div>
    </section>
  );
};

