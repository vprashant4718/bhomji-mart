'use client';

import React from 'react';
import Link from 'next/link';
import { Category } from '../../lib/types';

interface CategoryGridProps {
  categories: Category[];
}

export const CategoryGrid: React.FC<CategoryGridProps> = ({ categories }) => {
  if (!categories || categories.length === 0) {
    return null;
  }

  const displayList = categories.map((cat) => ({
    name: cat.name,
    slug: cat.slug,
    count: cat.productCount !== undefined && cat.productCount > 0 ? `${cat.productCount}+ Items` : 'Fresh In Stock',
    img: cat.image || 'https://images.unsplash.com/photo-1610832958506-aa56368176cf?w=200',
  }));

  return (
    <section className="w-full py-4 sm:py-space-lg">
      <div className="flex items-center justify-between gap-space-sm mb-3 sm:mb-space-md">
        <div>
          <div className="flex items-center gap-space-xs font-label-sm text-[10px] sm:text-xs text-secondary uppercase tracking-widest font-bold">
            <span>Aisle Directory</span>
          </div>
          <h2 className="font-headline text-lg sm:text-2xl lg:text-headline-lg text-on-surface tracking-tight font-extrabold">
            Shop by Category
          </h2>
        </div>
        <Link
          href="/products"
          className="inline-flex items-center gap-1 font-label-md text-xs sm:text-sm text-secondary hover:text-primary transition-colors font-bold group"
        >
          <span>View All Aisles</span>
          <span className="material-symbols-outlined text-[16px] sm:text-[18px] group-hover:translate-x-0.5 transition-transform">
            arrow_forward
          </span>
        </Link>
      </div>

      <div className="grid grid-cols-4 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-2 sm:gap-3.5">
        {displayList.map((cat) => (
          <Link
            key={cat.slug}
            href={`/products?category=${cat.slug}`}
            className="group flex flex-col items-center text-center p-2 sm:p-3 rounded-xl sm:rounded-2xl bg-surface-container-lowest hover:bg-surface-container-low transition-all duration-200 shadow-2xs hover:shadow-md border border-surface-container/60 hover:border-primary/40"
          >
            <div className="w-13 h-13 sm:w-16 sm:h-16 rounded-xl sm:rounded-2xl bg-surface-container-low group-hover:bg-surface-container-lowest flex items-center justify-center overflow-hidden mb-1.5 shadow-inner p-1">
              <img
                src={cat.img}
                alt={cat.name}
                className="w-full h-full object-contain group-hover:scale-110 transition-transform duration-300"
                loading="lazy"
              />
            </div>
            <span className="font-label-md text-[11px] sm:text-xs font-bold text-on-surface line-clamp-1 group-hover:text-primary transition-colors">
              {cat.name}
            </span>
            <span className="text-[10px] text-on-surface-variant font-medium hidden sm:inline-block">
              {cat.count}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
};
