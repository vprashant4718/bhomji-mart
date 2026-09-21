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
      {/* OFFERS & PROMOTIONS SECTION */}
      <section className="w-full py-space-md" id="offers-promotions">
        <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-space-xs mb-space-md">
          <div>
            <span className="font-label-sm text-label-sm text-secondary uppercase tracking-widest font-bold">
              Smart Kitchen Savings
            </span>
            <h2 className="font-headline-lg text-headline-lg text-on-surface tracking-tight">
              Fresh deals for your everyday needs
            </h2>
          </div>
          <span className="font-body-sm text-body-sm text-on-surface-variant">
            Discounts applied automatically at checkout
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-space-md">
          {/* Promo Card 1 */}
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary to-primary-container text-on-primary p-space-lg flex flex-col justify-between shadow-md">
            <div className="flex flex-col gap-space-xs z-10">
              <span className="inline-block bg-secondary-container text-on-secondary-container font-label-sm text-label-sm px-2.5 py-1 rounded-full font-bold w-max">
                Morning Harvest Deal
              </span>
              <h3 className="font-headline-md text-headline-md font-bold mt-2 leading-tight">
                Flat 20% OFF
              </h3>
              <p className="font-body-md text-body-md text-on-primary-container max-w-[240px]">
                On Organic Seasonal Fruits &amp; Farm Greens harvest.
              </p>
            </div>
            <div className="pt-space-lg z-10 flex items-center justify-between">
              <div className="bg-surface-container-lowest/15 px-3 py-1.5 rounded-lg flex items-center gap-2 backdrop-blur-xs">
                <span className="font-label-sm text-label-sm text-on-primary-container">Use Code:</span>
                <span className="font-label-md text-label-md font-bold tracking-widest text-secondary-fixed">
                  FRESH20
                </span>
              </div>
              <button
                type="button"
                className="bg-secondary-fixed text-on-secondary-fixed hover:bg-secondary-fixed-dim px-3 py-1.5 rounded-lg font-label-sm text-label-sm font-bold flex items-center gap-1 transition-colors"
              >
                <span>Claimed</span>
                <span className="material-symbols-outlined text-[16px]">check</span>
              </button>
            </div>
            <div className="absolute -right-8 -bottom-8 w-36 h-36 rounded-full bg-surface-tint/20 blur-2xl pointer-events-none" />
          </div>

          {/* Promo Card 2 */}
          <div className="relative overflow-hidden rounded-2xl bg-surface-container-low text-on-surface p-space-lg flex flex-col justify-between shadow-xs border border-surface-container">
            <div className="flex flex-col gap-space-xs z-10">
              <span className="inline-block bg-surface-container-high text-primary font-label-sm text-label-sm px-2.5 py-1 rounded-full font-bold w-max">
                Pantry Stock-up
              </span>
              <h3 className="font-headline-md text-headline-md font-bold text-primary mt-2 leading-tight">
                Save up to ₹150
              </h3>
              <p className="font-body-md text-body-md text-on-surface-variant max-w-[240px]">
                On Wood Pressed Oils &amp; Pure Bilona Cow Ghee combos.
              </p>
            </div>
            <div className="pt-space-lg z-10 flex items-center justify-between">
              <div className="flex items-center gap-1.5 font-label-md text-label-md text-secondary font-bold">
                <span className="material-symbols-outlined text-[18px]">inventory_2</span>
                <span>Bundle &amp; Save</span>
              </div>
              <Link
                href="/products?category=oil-and-ghee"
                className="bg-primary text-on-primary hover:bg-primary-container px-3 py-1.5 rounded-lg font-label-sm text-label-sm font-bold transition-colors"
              >
                Explore Combos
              </Link>
            </div>
            <div className="absolute right-0 bottom-0 translate-x-4 translate-y-4 opacity-10 text-primary pointer-events-none">
              <span className="material-symbols-outlined text-[120px]">oil_barrel</span>
            </div>
          </div>

          {/* Promo Card 3 */}
          <div className="relative overflow-hidden rounded-2xl bg-surface-container-high text-on-surface p-space-lg flex flex-col justify-between shadow-xs border border-surface-container">
            <div className="flex flex-col gap-space-xs z-10">
              <span className="inline-block bg-primary text-on-primary font-label-sm text-label-sm px-2.5 py-1 rounded-full font-bold w-max">
                Welcome Neighbor
              </span>
              <h3 className="font-headline-md text-headline-md font-bold text-primary mt-2 leading-tight">
                ₹100 Instant Credit
              </h3>
              <p className="font-body-md text-body-md text-on-surface-variant max-w-[240px]">
                Credited automatically on your first order over ₹500.
              </p>
            </div>
            <div className="pt-space-lg z-10 flex items-center justify-between">
              <div className="text-body-sm font-body-sm text-on-surface-variant flex items-center gap-1">
                <span className="material-symbols-outlined text-[18px] text-secondary">verified</span>
                <span>Auto applied</span>
              </div>
              <Link
                href="/products"
                className="bg-surface-container-lowest text-primary hover:bg-surface-container px-3 py-1.5 rounded-lg font-label-sm text-label-sm font-bold shadow-xs transition-colors border border-surface-container"
              >
                Start Basket
              </Link>
            </div>
            <div className="absolute -right-6 -bottom-6 w-32 h-32 rounded-full bg-secondary-container/20 blur-xl pointer-events-none" />
          </div>
        </div>
      </section>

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
