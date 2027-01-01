'use client';

import React from 'react';
import Link from 'next/link';
import { Category } from '../../lib/types';
import { optimizeImageUrl } from '../../lib/image';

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
    img: cat.image || 'https://images.unsplash.com/photo-1610832958506-aa56368176cf?w=200',
  }));

  return (
    <section className="w-full pt-1 pb-4 sm:pt-2 sm:pb-5">
      <div className="mb-2.5 sm:mb-3">
        <div className="flex items-center gap-space-xs font-label-sm text-[10px] sm:text-xs text-secondary uppercase tracking-widest font-bold">
          <span>Aisle Directory</span>
        </div>
        <h2 className="font-headline text-lg sm:text-2xl lg:text-headline-lg text-on-surface tracking-tight font-extrabold">
          Shop by Category
        </h2>
      </div>

      <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-7 xl:grid-cols-8 gap-2 sm:gap-2.5">
        {displayList.map((cat) => (
          <Link
            key={cat.slug}
            href={`/products?category=${cat.slug}`}
            className="group flex flex-col items-center text-center p-2 sm:p-2.5 rounded-xl sm:rounded-2xl bg-surface-container-lowest hover:bg-surface-container-low transition-all duration-200 shadow-2xs hover:shadow-md border border-surface-container/60 hover:border-primary/40"
          >
            <div className="w-13 h-13 sm:w-16 sm:h-16 rounded-xl sm:rounded-2xl bg-surface-container-low group-hover:bg-surface-container-lowest flex items-center justify-center overflow-hidden mb-1.5 shadow-inner p-1">
              <img
                src={optimizeImageUrl(cat.img, 160, 75)}
                alt=""
                width={64}
                height={64}
                className="w-full h-full object-contain group-hover:scale-110 transition-transform duration-300"
                loading="lazy"
                decoding="async"
                onError={(e) => {
                  (e.target as HTMLImageElement).src =
                    'https://images.unsplash.com/photo-1542838132-92c53300491e?w=160&auto=format&fit=crop&q=75';
                }}
              />
            </div>
            <span className="font-label-md text-[11px] sm:text-xs font-bold text-on-surface text-center leading-[1.2] min-h-[2.3rem] flex items-center justify-center px-0.5 group-hover:text-primary transition-colors break-words">
              {cat.name}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
};
