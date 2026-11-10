'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { Category, Product } from '../../lib/types';
import { ProductCard } from '../product/ProductCard';

interface CategoryProductSectionsProps {
  categories?: Category[];
  products?: Product[];
  shelves?: { category: Category; products: Product[] }[];
  isLoading?: boolean;
}

export const CategoryProductSections: React.FC<CategoryProductSectionsProps> = ({
  categories = [],
  products = [],
  shelves,
  isLoading = false,
}) => {
  // Use direct shelves from server if provided, otherwise group products by category
  const categoryShelves = useMemo(() => {
    if (shelves && shelves.length > 0) {
      return shelves;
    }

    if (!categories || categories.length === 0 || !products || products.length === 0) {
      return [];
    }

    return categories
      .map((cat) => {
        const catProducts = products.filter((p) => {
          if (!p.category) return false;
          // Category object populated
          if (typeof p.category === 'object') {
            return (
              p.category._id === cat._id ||
              p.category.slug === cat.slug ||
              p.category.name?.toLowerCase().trim() === cat.name.toLowerCase().trim()
            );
          }
          // Category as string ID or slug
          return p.category === cat._id || p.category === cat.slug;
        });

        return {
          category: cat,
          products: catProducts,
        };
      })
      .filter((shelf) => shelf.products.length > 0);
  }, [shelves, categories, products]);

  if (isLoading) {
    return (
      <div className="w-full space-y-10 py-8">
        {[1, 2, 3].map((n) => (
          <div key={n} className="space-y-4 animate-pulse">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-surface-container rounded-2xl" />
              <div className="space-y-2">
                <div className="w-48 h-5 bg-surface-container rounded" />
                <div className="w-32 h-3 bg-surface-container-high rounded" />
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
              {[1, 2, 3, 4, 5, 6].map((p) => (
                <div key={p} className="h-64 bg-surface-container-low rounded-2xl border border-surface-container" />
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (categoryShelves.length === 0) {
    return null;
  }

  return (
    <div className="w-full space-y-10 sm:space-y-14 py-4 sm:py-6">
      {categoryShelves.map(({ category: cat, products: catProducts }, index) => {
        // Show up to 6 products per category shelf on home page
        const displayProducts = catProducts.slice(0, 6);

        return (
          <section
            key={cat._id}
            id={`category-shelf-${cat.slug}`}
            className="w-full pb-8 sm:pb-10 border-b border-surface-container/70 last:border-b-0 animate-in fade-in duration-300"
          >
            {/* Category Shelf Header Bar */}
            <div className="flex items-center justify-between gap-2 mb-3 sm:mb-6">
              <div className="flex items-center gap-2.5 sm:gap-4 min-w-0">
                {/* Category Thumbnail / Icon Avatar */}
                <div className="w-10 h-10 sm:w-14 sm:h-14 rounded-xl sm:rounded-2xl bg-surface-container-low overflow-hidden flex items-center justify-center shrink-0 border border-surface-container shadow-xs">
                  {cat.image ? (
                    <img
                      src={cat.image}
                      alt={cat.name}
                      className="w-full h-full object-cover transition-transform hover:scale-110 duration-300"
                      loading="lazy"
                    />
                  ) : (
                    <span className="material-symbols-outlined text-[22px] sm:text-[26px] text-primary">
                      {cat.icon || 'storefront'}
                    </span>
                  )}
                </div>

                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                    <h2 className="font-headline text-lg sm:text-2xl lg:text-3xl font-extrabold text-on-surface tracking-tight truncate">
                      {cat.name}
                    </h2>
                    <span className="inline-flex items-center gap-1 bg-secondary-container/40 text-secondary font-bold text-[10px] sm:text-xs px-2 sm:px-2.5 py-0.5 rounded-full border border-secondary-container/60 shrink-0">
                      <span className="w-1.5 h-1.5 rounded-full bg-secondary animate-pulse" />
                      <span>{catProducts.length}+ Items</span>
                    </span>
                  </div>
                  {cat.description && (
                    <p className="font-body text-[11px] sm:text-sm text-on-surface-variant line-clamp-1 mt-0.5 max-w-xl">
                      {cat.description}
                    </p>
                  )}
                </div>
              </div>

              {/* Top-Right Quick Link (Visible on mobile & desktop) */}
              <Link
                href={`/products?category=${cat.slug}`}
                className="inline-flex items-center gap-1 font-bold text-xs sm:text-sm text-secondary hover:text-primary transition-colors group cursor-pointer shrink-0"
              >
                <span>View All</span>
                <span className="material-symbols-outlined text-[16px] sm:text-[18px] group-hover:translate-x-1 transition-transform">
                  arrow_forward
                </span>
              </Link>
            </div>

            {/* Product Cards Grid: 2 on mobile, 3 on sm, 4 on md, 5 on lg, 6 on xl */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2 sm:gap-4">
              {displayProducts.map((product) => (
                <ProductCard key={product._id} product={product} />
              ))}
            </div>

            {/* Dedicated Action Button: See all products of this category */}
            <div className="flex justify-center mt-5 sm:mt-8 px-2">
              <Link
                href={`/products?category=${cat.slug}`}
                className="inline-flex items-center justify-center gap-2 px-4 sm:px-8 py-2.5 sm:py-3 rounded-xl sm:rounded-2xl bg-surface-container-low hover:bg-primary hover:text-on-primary text-primary font-bold text-xs sm:text-sm border border-surface-container hover:border-primary shadow-xs hover:shadow-md transition-all active:scale-[0.98] group cursor-pointer max-w-full"
              >
                <span className="truncate">See all {cat.name} products ({catProducts.length})</span>
                <span className="material-symbols-outlined text-[16px] sm:text-[18px] group-hover:translate-x-1.5 transition-transform shrink-0">
                  arrow_forward
                </span>
              </Link>
            </div>
          </section>
        );
      })}
    </div>
  );
};
