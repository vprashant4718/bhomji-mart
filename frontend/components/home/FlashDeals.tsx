'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Product } from '../../lib/types';
import { ProductCard } from '../product/ProductCard';

interface FlashDealsProps {
  products: Product[];
  title?: string;
  subtitle?: string;
}

export const FlashDeals: React.FC<FlashDealsProps> = ({
  products,
  title = 'Popular Products',
  subtitle = 'Top Daily Picks',
}) => {
  const [activeFilter, setActiveFilter] = useState('all');

  if (!products || products.length === 0) return null;

  const filteredProducts = products.filter((p) => {
    if (activeFilter === 'all') return true;
    const catName = (p.category?.name || '').toLowerCase();
    if (activeFilter === 'produce') {
      return catName.includes('fruit') || catName.includes('veg');
    }
    if (activeFilter === 'essentials') {
      return catName.includes('milk') || catName.includes('dairy') || catName.includes('atta') || catName.includes('dal');
    }
    if (activeFilter === 'value') {
      return p.mrp > p.sellingPrice;
    }
    return true;
  });

  return (
    <div className="w-full space-y-space-lg">


      {/* POPULAR PRODUCTS SECTION */}
      <section className="w-full py-space-md" id="popular-products">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-space-md mb-space-md">
          <div>
            <span className="font-label-sm text-label-sm text-secondary uppercase tracking-widest font-bold">
              {subtitle}
            </span>
            <h2 className="font-headline-lg text-headline-lg text-on-surface tracking-tight">
              {title}
            </h2>
          </div>

          {/* Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto pb-1 md:pb-0">
            <button
              onClick={() => setActiveFilter('all')}
              className={`px-4 py-1.5 rounded-full font-label-md text-label-md whitespace-nowrap transition-colors ${
                activeFilter === 'all'
                  ? 'bg-primary text-on-primary shadow-xs font-bold'
                  : 'bg-surface-container-lowest text-on-surface-variant hover:text-on-surface shadow-xs border border-surface-container'
              }`}
            >
              All
            </button>
            <button
              onClick={() => setActiveFilter('produce')}
              className={`px-4 py-1.5 rounded-full font-label-md text-label-md whitespace-nowrap transition-colors ${
                activeFilter === 'produce'
                  ? 'bg-primary text-on-primary shadow-xs font-bold'
                  : 'bg-surface-container-lowest text-on-surface-variant hover:text-on-surface shadow-xs border border-surface-container'
              }`}
            >
              Fresh Produce
            </button>
            <button
              onClick={() => setActiveFilter('essentials')}
              className={`px-4 py-1.5 rounded-full font-label-md text-label-md whitespace-nowrap transition-colors ${
                activeFilter === 'essentials'
                  ? 'bg-primary text-on-primary shadow-xs font-bold'
                  : 'bg-surface-container-lowest text-on-surface-variant hover:text-on-surface shadow-xs border border-surface-container'
              }`}
            >
              Daily Essentials
            </button>
            <button
              onClick={() => setActiveFilter('value')}
              className={`px-4 py-1.5 rounded-full font-label-md text-label-md whitespace-nowrap transition-colors ${
                activeFilter === 'value'
                  ? 'bg-primary text-on-primary shadow-xs font-bold'
                  : 'bg-surface-container-lowest text-on-surface-variant hover:text-on-surface shadow-xs border border-surface-container'
              }`}
            >
              Best Value
            </button>
          </div>
        </div>

        {/* Product Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-space-sm sm:gap-space-md">
          {filteredProducts.map((product) => (
            <ProductCard key={product._id} product={product} />
          ))}
        </div>
      </section>
    </div>
  );
};
