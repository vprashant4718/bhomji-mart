'use client';

import React from 'react';
import Link from 'next/link';

interface TrendingSearchesProps {
  categories?: Array<{ name: string; slug: string }>;
}

export const TrendingSearches: React.FC<TrendingSearchesProps> = ({ categories = [] }) => {
  if (!categories || categories.length === 0) {
    return null;
  }

  return (
    <section className="w-full py-4 sm:py-6 border-t border-surface-container/70 animate-in fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 mb-3">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-[20px] text-primary">trending_up</span>
          <h3 className="font-headline text-sm sm:text-base font-extrabold text-on-surface tracking-tight">
            Trending Grocery Aisles
          </h3>
        </div>
        <span className="text-[11px] text-on-surface-variant">
          Fast-track your shopping with popular daily grocery aisles
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
        {categories.slice(0, 10).map((cat) => (
          <Link
            key={cat.slug}
            href={`/products?category=${cat.slug}`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface-container-low hover:bg-primary hover:text-on-primary text-on-surface text-xs font-semibold border border-surface-container/70 hover:border-primary shadow-2xs hover:shadow-xs transition-all active:scale-95 group"
          >
            <span className="material-symbols-outlined text-[14px] text-outline group-hover:text-on-primary transition-colors">
              storefront
            </span>
            <span>{cat.name}</span>
          </Link>
        ))}
      </div>
    </section>
  );
};
