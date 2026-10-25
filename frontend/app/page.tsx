'use client';

import React, { useEffect, useState } from 'react';
import { HeroBanner } from '../components/home/HeroBanner';
import { CategoryGrid } from '../components/home/CategoryGrid';
import { FlashDeals } from '../components/home/FlashDeals';
import { HomeProductFeed } from '../components/home/HomeProductFeed';
import { TrustPillars } from '../components/home/TrustPillars';
import { api } from '../lib/api';
import { Category, Product } from '../lib/types';

export default function HomePage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [popularProducts, setPopularProducts] = useState<Product[]>([]);
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const [catRes, prodRes, allProdRes] = await Promise.allSettled([
          api.getCategories(),
          api.getProducts({ isPopular: 'true', limit: 12 }),
          api.getProducts({ limit: 12 }),
        ]);

        if (catRes.status === 'fulfilled' && catRes.value.success) {
          setCategories(catRes.value.categories || []);
        }

        if (prodRes.status === 'fulfilled' && prodRes.value.success) {
          setPopularProducts(prodRes.value.products || []);
        }

        if (allProdRes.status === 'fulfilled' && allProdRes.value.success) {
          setAllProducts(allProdRes.value.products || []);
        }
      } catch (err) {
        console.error('Error loading homepage data:', err);
      } finally {
        setIsLoading(false);
      }
    }

    loadData();
  }, []);

  return (
    <div className="w-full px-4 sm:px-8 flex flex-col">
      {/* Hero Banner */}
      <HeroBanner />

      {/* Category Explorer */}
      <CategoryGrid categories={categories} />

      {isLoading ? (
        <div className="py-20 flex flex-col items-center justify-center text-on-surface-variant">
          <span className="material-symbols-outlined text-[36px] text-primary animate-spin mb-2">
            progress_activity
          </span>
          <p className="font-label-md text-label-md">Fetching freshest groceries...</p>
        </div>
      ) : (
        <>
          {/* Popular / Flash Deals */}
          {popularProducts.length > 0 ? (
            <FlashDeals
              products={popularProducts}
              title="Popular Products"
              subtitle="Top Daily Picks"
            />
          ) : allProducts.length > 0 ? (
            <FlashDeals
              products={allProducts}
              title="Featured Daily Staples"
              subtitle="Fresh harvest direct to your door"
            />
          ) : (
            <div className="bg-surface-container-lowest rounded-2xl border border-surface-container p-8 text-center my-8 shadow-xs">
              <span className="material-symbols-outlined text-[32px] text-primary mx-auto mb-2">
                storefront
              </span>
              <h3 className="font-headline-sm text-headline-sm text-on-surface">Store Catalog Initializing</h3>
              <p className="font-body-sm text-body-sm text-on-surface-variant max-w-md mx-auto mt-1">
                Products added by the admin will automatically show up here.
              </p>
            </div>
          )}

          {/* Infinite Scroll Products Catalog Feed */}
          <HomeProductFeed categories={categories} />

          {/* Trust Pillars & Physical Store Map Strip */}
          <TrustPillars />
        </>
      )}
    </div>
  );
}
