'use client';

import React, { useEffect, useState } from 'react';
import { HeroCarousel } from '../components/home/HeroCarousel';
import { CategoryGrid } from '../components/home/CategoryGrid';
import { CategoryProductSections } from '../components/home/CategoryProductSections';
import { ProductShelf } from '../components/home/ProductShelf';
import { DealsShelf } from '../components/home/DealsShelf';
import { TrendingSearches } from '../components/home/TrendingSearches';
import { StoreAppPromo } from '../components/home/StoreAppPromo';
import { api } from '../lib/api';
import { HomepageFeedResponse } from '../lib/types';

export default function HomePage() {
  const [feed, setFeed] = useState<HomepageFeedResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadHomepage = async () => {
    try {
      setIsLoading(true);
      setLoadError(null);
      const res = await api.getHomepageFeed();
      if (res && res.success) {
        setFeed(res);
      }
    } catch (err: any) {
      console.error('Error loading homepage feed:', err);
      setLoadError(err?.message || 'Unable to connect to Bhomji Mart grocery services.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadHomepage();
  }, []);

  if (loadError && !feed) {
    return (
      <div className="w-full px-4 py-20 flex flex-col items-center justify-center text-center">
        <div className="w-16 h-16 rounded-full bg-error-container text-error flex items-center justify-center mb-4 shadow-2xs">
          <span className="material-symbols-outlined text-[32px]">cloud_off</span>
        </div>
        <h2 className="text-base sm:text-lg font-bold text-on-surface">Store Services Temporarily Unavailable</h2>
        <p className="text-xs text-on-surface-variant max-w-md mt-1.5 mb-6 leading-relaxed">
          {loadError}
        </p>
        <button
          type="button"
          onClick={() => loadHomepage()}
          className="px-5 py-2.5 rounded-xl bg-primary text-on-primary font-bold text-xs shadow-xs hover:bg-primary-container transition-all cursor-pointer flex items-center gap-2"
        >
          <span className="material-symbols-outlined text-[16px]">refresh</span>
          <span>Retry Connection</span>
        </button>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="w-full px-3 sm:px-6 md:px-8 py-6 space-y-6">
        {/* Banner Skeleton */}
        <div className="w-full h-48 sm:h-72 rounded-3xl bg-surface-container-low animate-pulse" />

        {/* Categories Skeleton */}
        <div className="space-y-3">
          <div className="h-6 w-40 bg-surface-container rounded animate-pulse" />
          <div className="grid grid-cols-4 sm:grid-cols-4 lg:grid-cols-8 gap-2 sm:gap-3">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <div key={i} className="h-24 rounded-2xl bg-surface-container-low animate-pulse" />
            ))}
          </div>
        </div>

        {/* Product Shelf Skeleton */}
        <div className="space-y-4 pt-4">
          <div className="h-7 w-60 bg-surface-container rounded animate-pulse" />
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-64 rounded-2xl bg-surface-container-low animate-pulse" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  const sections = feed?.sections;
  const categories = feed?.categories || [];
  const banners = feed?.banners || [];

  const hasAnyProducts =
    (sections?.bestsellers && sections.bestsellers.length > 0) ||
    (sections?.dailyEssentials && sections.dailyEssentials.length > 0) ||
    (sections?.categoryShelves && sections.categoryShelves.length > 0) ||
    (sections?.deals && sections.deals.length > 0);

  return (
    <div className="w-full px-3 sm:px-6 md:px-8 flex flex-col space-y-2">
      {/* SECTION 2: Quick Grocery Categories (Aisle Directory) */}
      <CategoryGrid categories={categories} />

      {/* SECTION 3: Promotional Banner Carousel */}
      <HeroCarousel banners={banners} />

      {/* SECTION 9: Buy Again (Rendered prominently if customer has past purchases) */}
      {sections?.buyAgain && sections.buyAgain.length > 0 && (
        <ProductShelf
          id="buy-again-shelf"
          badgeText="Personalized Picks"
          badgeIcon="history"
          title="Buy Again"
          subtitle="Quickly reorder everyday staples from your recent shopping baskets"
          products={sections.buyAgain}
          viewAllLink="/orders"
          viewAllText="Order History"
          maxDisplay={6}
          highlightTheme="amber"
        />
      )}

      {/* SECTION 4: Bestsellers / Most Loved Products */}
      {sections?.bestsellers && sections.bestsellers.length > 0 && (
        <ProductShelf
          id="bestsellers-shelf"
          badgeText="Customer Favorites"
          badgeIcon="award_star"
          title="Bestsellers — Most Loved Products"
          subtitle="Top rated groceries and high-demand daily essentials loved by Bhomji Mart customers"
          products={sections.bestsellers}
          viewAllLink="/products?isPopular=true"
          viewAllText="View All Bestsellers"
          maxDisplay={6}
          highlightTheme="default"
        />
      )}

      {/* SECTION 5: Everyday Essentials */}
      {sections?.dailyEssentials && sections.dailyEssentials.length > 0 && (
        <ProductShelf
          id="daily-essentials-shelf"
          badgeText="Kitchen Staples"
          badgeIcon="kitchen"
          title="Everyday Essentials"
          subtitle="Fresh milk, artisan breads, unpolished dals, premium rice, and pure cooking oils"
          products={sections.dailyEssentials}
          viewAllLink="/products?category=atta-rice-dals"
          viewAllText="Shop All Essentials"
          maxDisplay={6}
          highlightTheme="emerald"
        />
      )}

      {/* SECTION 6: Deals & Savings (Deals You Don't Want to Miss) */}
      {sections?.deals && sections.deals.length > 0 && (
        <DealsShelf products={sections.deals} />
      )}

      {/* SECTION 7: Shop by Category Shelves (Solves 100-limit clamp, independent category shelves) */}
      {sections?.categoryShelves && sections.categoryShelves.length > 0 && (
        <CategoryProductSections shelves={sections.categoryShelves} />
      )}

      {/* SECTION 8: Fresh Arrivals */}
      {sections?.freshArrivals && sections.freshArrivals.length > 0 && (
        <ProductShelf
          id="fresh-arrivals-shelf"
          badgeText="Fresh in Store"
          badgeIcon="new_releases"
          title="Fresh Arrivals"
          subtitle="Newly harvested farm produce, seasonal fruits, and fresh store arrivals"
          products={sections.freshArrivals}
          viewAllLink="/products?sort=newest"
          viewAllText="Explore New Additions"
          maxDisplay={6}
          highlightTheme="blue"
        />
      )}

      {/* SECTION 9: Trending Grocery Searches */}
      <TrendingSearches categories={categories} />

      {/* SECTION 10: Bhomji Mart Quick Commerce Mobile App Promo */}
      {/* <StoreAppPromo /> */}

      {/* Catalog Empty State Fallback */}
      {!hasAnyProducts && (
        <div className="bg-surface-container-lowest rounded-2xl border border-surface-container p-8 text-center my-8 shadow-xs">
          <span className="material-symbols-outlined text-[32px] text-primary mx-auto mb-2">
            storefront
          </span>
          <h3 className="font-headline-sm text-headline-sm text-on-surface">Store Catalog Initializing</h3>
          <p className="font-body-sm text-body-sm text-on-surface-variant max-w-md mx-auto mt-1">
            Products added by the store manager will automatically appear here.
          </p>
        </div>
      )}
    </div>
  );
}
