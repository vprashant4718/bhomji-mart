'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { api } from '../../lib/api';
import { Product, Category } from '../../lib/types';
import { ProductCard } from '../product/ProductCard';

interface HomeProductFeedProps {
  categories?: Category[];
}

export const HomeProductFeed: React.FC<HomeProductFeedProps> = ({ categories = [] }) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [products, setProducts] = useState<Product[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  const sentinelRef = useRef<HTMLDivElement>(null);
  const isFetchingRef = useRef(false);

  // Fetch initial page when category changes
  const fetchInitialProducts = useCallback(async (catSlug: string) => {
    setIsLoading(true);
    setProducts([]);
    setPage(1);
    isFetchingRef.current = true;

    try {
      const params: Record<string, any> = {
        page: 1,
        limit: 16,
      };
      if (catSlug !== 'all') {
        params.category = catSlug;
      }

      const res = await api.getProducts(params);
      if (res.success) {
        setProducts(res.products || []);
        const totalCount = res.pagination?.total ?? res.products.length;
        setTotal(totalCount);
        setHasMore((res.products?.length || 0) < totalCount && (res.pagination?.page || 1) < (res.pagination?.pages || 1));
      }
    } catch (err) {
      console.error('Failed to fetch home products:', err);
    } finally {
      setIsLoading(false);
      isFetchingRef.current = false;
    }
  }, []);

  // Trigger initial fetch or category change
  useEffect(() => {
    fetchInitialProducts(selectedCategory);
  }, [selectedCategory, fetchInitialProducts]);

  // Load next page function
  const loadMore = useCallback(async () => {
    if (isFetchingRef.current || !hasMore || isLoading || isLoadingMore) return;

    isFetchingRef.current = true;
    setIsLoadingMore(true);

    const nextPage = page + 1;
    try {
      const params: Record<string, any> = {
        page: nextPage,
        limit: 16,
      };
      if (selectedCategory !== 'all') {
        params.category = selectedCategory;
      }

      const res = await api.getProducts(params);
      if (res.success && res.products?.length) {
        setProducts((prev) => {
          const existingIds = new Set(prev.map((p) => p._id));
          const newUnique = res.products.filter((p: Product) => !existingIds.has(p._id));
          return [...prev, ...newUnique];
        });
        setPage(nextPage);
        const totalCount = res.pagination?.total ?? total;
        setTotal(totalCount);
        setHasMore(nextPage < (res.pagination?.pages || 1));
      } else {
        setHasMore(false);
      }
    } catch (err) {
      console.error('Failed to load more products:', err);
      setHasMore(false);
    } finally {
      setIsLoadingMore(false);
      isFetchingRef.current = false;
    }
  }, [hasMore, isLoading, isLoadingMore, page, selectedCategory, total]);

  // Setup IntersectionObserver for infinite scrolling
  useEffect(() => {
    if (!hasMore || isLoading || isLoadingMore) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !isFetchingRef.current) {
          loadMore();
        }
      },
      {
        rootMargin: '300px', // Pre-fetch before user hits bottom
        threshold: 0.05,
      }
    );

    const target = sentinelRef.current;
    if (target) {
      observer.observe(target);
    }

    return () => {
      if (target) observer.unobserve(target);
    };
  }, [hasMore, isLoading, isLoadingMore, loadMore]);

  return (
    <section className="w-full py-space-md" id="all-products-feed">
      {/* Header & Category Chips */}
      <div className="flex flex-col md:flex-row items-start md:items-end justify-between gap-space-md mb-space-md">
        <div>
          <span className="font-label-sm text-label-sm text-secondary uppercase tracking-widest font-bold">
            Infinite Freshness
          </span>
          <h2 className="font-headline-lg text-headline-lg text-on-surface tracking-tight">
            Explore All Groceries &amp; Staples
          </h2>
          <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
            Scroll down to view fresh products continuously updated from our fulfillment bays.
          </p>
        </div>

        {/* Quick Category Tabs */}
        {categories.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto pb-1 md:pb-0 scrollbar-none">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`px-3.5 py-1.5 rounded-full font-label-md text-xs sm:text-sm whitespace-nowrap transition-all cursor-pointer ${
                selectedCategory === 'all'
                  ? 'bg-primary text-on-primary shadow-xs font-bold'
                  : 'bg-surface-container-low text-on-surface-variant hover:text-on-surface hover:bg-surface-container border border-surface-container/60'
              }`}
            >
              All Items ({total || products.length})
            </button>
            {categories.slice(0, 7).map((cat) => {
              const isSelected = selectedCategory === cat.slug || selectedCategory === cat._id;
              return (
                <button
                  key={cat._id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.slug || cat._id)}
                  className={`px-3.5 py-1.5 rounded-full font-label-md text-xs sm:text-sm whitespace-nowrap transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-primary text-on-primary shadow-xs font-bold'
                      : 'bg-surface-container-low text-on-surface-variant hover:text-on-surface hover:bg-surface-container border border-surface-container/60'
                  }`}
                >
                  {cat.name}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Main Product Grid */}
      {isLoading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-space-sm sm:gap-space-md">
          {[...Array(8)].map((_, i) => (
            <div
              key={i}
              className="rounded-xl bg-surface-container-lowest p-space-md border border-surface-container space-y-3 animate-pulse"
            >
              <div className="w-full aspect-square bg-surface-container-low rounded-lg" />
              <div className="h-4 bg-surface-container rounded w-3/4" />
              <div className="h-3 bg-surface-container rounded w-1/2" />
              <div className="h-8 bg-surface-container rounded-lg w-full mt-4" />
            </div>
          ))}
        </div>
      ) : products.length > 0 ? (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-space-sm sm:gap-space-md">
            {products.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>

          {/* Loading More Indicator Skeletons */}
          {isLoadingMore && (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-space-sm sm:gap-space-md mt-4 animate-in fade-in">
              {[...Array(4)].map((_, i) => (
                <div
                  key={`skeleton-more-${i}`}
                  className="rounded-xl bg-surface-container-lowest p-space-md border border-surface-container space-y-3 animate-pulse"
                >
                  <div className="w-full aspect-square bg-surface-container-low rounded-lg" />
                  <div className="h-4 bg-surface-container rounded w-3/4" />
                  <div className="h-3 bg-surface-container rounded w-1/2" />
                  <div className="h-8 bg-surface-container rounded-lg w-full mt-4" />
                </div>
              ))}
            </div>
          )}

          {/* Invisible Sentinel Element to trigger loadMore */}
          <div ref={sentinelRef} className="h-12 w-full flex items-center justify-center my-2">
            {isLoadingMore && (
              <div className="flex items-center gap-2 text-primary font-label-md text-xs py-2">
                <span className="material-symbols-outlined text-[18px] animate-spin">progress_activity</span>
                <span>Loading more fresh groceries...</span>
              </div>
            )}
          </div>

          {/* End of Catalog Message or Fallback manual Load Button */}
          {!hasMore && products.length > 0 && (
            <div className="mt-8 mb-4 py-4 px-6 rounded-2xl bg-surface-container-low border border-surface-container/60 text-center flex flex-col sm:flex-row items-center justify-center gap-2 text-on-surface-variant font-body-sm text-xs sm:text-sm">
              <span className="material-symbols-outlined text-secondary text-[20px]">verified</span>
              <span>
                You have reached the end of the aisle! All <strong>{total || products.length}</strong> fresh products displayed.
              </span>
            </div>
          )}

          {hasMore && !isLoadingMore && (
            <div className="text-center mt-3 mb-6">
              <button
                type="button"
                onClick={loadMore}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-surface-container-low hover:bg-surface-container text-on-surface font-label-md text-xs font-semibold border border-surface-container transition-all cursor-pointer shadow-2xs hover:shadow-xs"
              >
                <span>Load More Groceries</span>
                <span className="material-symbols-outlined text-[16px]">expand_more</span>
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="bg-surface-container-lowest rounded-2xl border border-surface-container p-8 text-center my-6 shadow-xs">
          <span className="material-symbols-outlined text-[36px] text-outline mx-auto mb-2">
            inventory_2
          </span>
          <h3 className="font-headline-sm text-headline-sm text-on-surface font-semibold">
            No products in this aisle currently
          </h3>
          <p className="font-body-sm text-body-sm text-on-surface-variant max-w-sm mx-auto mt-1">
            Check back soon or select another category above.
          </p>
        </div>
      )}
    </section>
  );
};
