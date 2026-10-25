'use client';

import React, { Suspense, useEffect, useState, useRef, useCallback } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import { api } from '../../lib/api';
import { Product, Category } from '../../lib/types';
import { ProductCard } from '../../components/product/ProductCard';

function ProductsCatalogContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const currentSearch = searchParams.get('search') || '';
  const currentCategory = searchParams.get('category') || '';
  const currentSort = searchParams.get('sort') || 'newest';

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  const sentinelRef = useRef<HTMLDivElement>(null);
  const isFetchingMoreRef = useRef(false);

  // Load categories once
  useEffect(() => {
    async function fetchCats() {
      try {
        const res = await api.getCategories();
        if (res.success) {
          setCategories(res.categories);
        }
      } catch (err) {
        console.error('Failed to load categories:', err);
      }
    }
    fetchCats();
  }, []);

  // Fetch initial products whenever search, category or sort changes
  useEffect(() => {
    let isCancelled = false;
    async function fetchProducts() {
      setIsLoading(true);
      setPage(1);
      setProducts([]);
      try {
        const res = await api.getProducts({
          search: currentSearch,
          category: currentCategory,
          sort: currentSort,
          page: 1,
          limit: 20,
        });
        if (!isCancelled && res.success) {
          setProducts(res.products || []);
          const totalCount = res.pagination?.total || res.products?.length || 0;
          setTotal(totalCount);
          setHasMore((res.products?.length || 0) < totalCount && (res.pagination?.page || 1) < (res.pagination?.pages || 1));
        }
      } catch (err) {
        console.error('Failed to fetch products:', err);
      } finally {
        if (!isCancelled) setIsLoading(false);
      }
    }
    fetchProducts();
    return () => {
      isCancelled = true;
    };
  }, [currentSearch, currentCategory, currentSort]);

  // Load next page of products
  const loadMore = useCallback(async () => {
    if (isFetchingMoreRef.current || !hasMore || isLoading || isLoadingMore) return;

    isFetchingMoreRef.current = true;
    setIsLoadingMore(true);

    const nextPage = page + 1;
    try {
      const res = await api.getProducts({
        search: currentSearch,
        category: currentCategory,
        sort: currentSort,
        page: nextPage,
        limit: 20,
      });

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
      isFetchingMoreRef.current = false;
    }
  }, [currentCategory, currentSearch, currentSort, hasMore, isLoading, isLoadingMore, page, total]);

  // IntersectionObserver for auto-scrolling
  useEffect(() => {
    if (!hasMore || isLoading || isLoadingMore) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !isFetchingMoreRef.current) {
          loadMore();
        }
      },
      {
        rootMargin: '300px',
        threshold: 0.05,
      }
    );

    const target = sentinelRef.current;
    if (target) observer.observe(target);

    return () => {
      if (target) observer.unobserve(target);
    };
  }, [hasMore, isLoading, isLoadingMore, loadMore]);

  const updateFilters = (newParams: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams.toString());
    Object.entries(newParams).forEach(([key, value]) => {
      if (value === null || value === '') {
        params.delete(key);
      } else {
        params.set(key, value);
      }
    });
    router.push(`/products?${params.toString()}`);
  };

  const selectedCategoryObj = categories.find(
    (c) => c.slug === currentCategory || c._id === currentCategory
  );

  return (
    <div className="w-full px-4 sm:px-8 py-space-sm space-y-space-md">
      {/* Top Utility Ribbon / Context Bar */}
      <div className="flex flex-wrap items-center justify-between gap-y-2 text-body-sm font-body-sm text-on-surface-variant">
        <nav aria-label="Breadcrumb" className="flex items-center gap-space-xs">
          <Link href="/" className="hover:text-primary transition-colors font-label-md text-label-md">
            Home
          </Link>
          <span className="material-symbols-outlined text-[14px] text-outline">chevron_right</span>
          <Link href="/products" className="hover:text-primary transition-colors font-label-md text-label-md">
            Aisles
          </Link>
          {selectedCategoryObj && (
            <>
              <span className="material-symbols-outlined text-[14px] text-outline">chevron_right</span>
              <span className="text-primary font-bold font-label-md text-label-md">
                {selectedCategoryObj.name}
              </span>
            </>
          )}
          {currentSearch && (
            <>
              <span className="material-symbols-outlined text-[14px] text-outline">chevron_right</span>
              <span className="text-primary font-bold font-label-md text-label-md">
                &ldquo;{currentSearch}&rdquo;
              </span>
            </>
          )}
        </nav>

        <div className="flex items-center gap-space-xs bg-primary/10 text-primary px-3 py-1 rounded-full text-label-sm font-label-sm">
          <span className="material-symbols-outlined text-[16px] text-secondary">bolt</span>
          <span className="font-medium">45-Min Express Local Doorstep Delivery Available</span>
        </div>
      </div>

      {/* Category / Search Header Banner */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-space-md bg-surface-container-lowest p-6 rounded-2xl border border-surface-container shadow-xs">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-headline-lg text-headline-lg text-primary tracking-tight">
              {currentSearch
                ? `Search: "${currentSearch}"`
                : selectedCategoryObj
                ? selectedCategoryObj.name
                : 'All Fresh Groceries'}
            </h1>
            <span className="bg-surface-container-high text-on-surface-variant font-label-sm text-label-sm px-2.5 py-1 rounded-full font-semibold">
              {total} products
            </span>
            {currentSearch && (
              <button
                onClick={() => updateFilters({ search: null })}
                className="inline-flex items-center gap-1 px-3 py-1 bg-secondary-container/30 hover:bg-secondary-container/60 text-secondary text-xs font-bold rounded-full border border-secondary-container transition-colors"
                title="Clear search query"
              >
                <span>Clear Search</span>
                <span className="material-symbols-outlined text-[14px]">close</span>
              </button>
            )}
          </div>
          <p className="mt-1 font-body-md text-body-md text-on-surface-variant max-w-2xl">
            Farm-to-door fresh harvests picked daily from local organic co-ops. Hand-graded, temperature-controlled, and packed in eco-friendly packaging.
          </p>
        </div>

        {/* Sort selector dropdown */}
        <div className="flex items-center gap-2 self-start md:self-auto">
          <span className="font-label-sm text-label-sm text-on-surface-variant font-semibold">Sort by:</span>
          <div className="relative">
            <select
              value={currentSort}
              onChange={(e) => updateFilters({ sort: e.target.value })}
              className="appearance-none bg-surface-container-low py-2 pl-3 pr-8 rounded-xl font-label-md text-label-md text-on-surface border border-surface-container-high focus:outline-none focus:ring-2 focus:ring-primary cursor-pointer"
            >
              <option value="newest">Newest Harvest</option>
              <option value="popular">Popular (Default)</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
            <span className="material-symbols-outlined text-[18px] absolute right-2.5 top-2.5 pointer-events-none text-outline">
              expand_more
            </span>
          </div>
        </div>
      </div>

      {/* Quick Category Chips Strip */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          onClick={() => updateFilters({ category: null })}
          className={`whitespace-nowrap px-4 py-2 rounded-full font-label-md text-label-md transition-all flex items-center gap-2 shadow-xs ${
            !currentCategory
              ? 'bg-primary text-on-primary'
              : 'bg-surface-container-lowest hover:bg-surface-container text-on-surface border border-surface-container'
          }`}
        >
          <span>All Groceries</span>
        </button>
        {categories.map((cat) => {
          const isSelected = currentCategory === cat.slug || currentCategory === cat._id;
          return (
            <button
              key={cat._id}
              onClick={() => updateFilters({ category: isSelected ? null : cat.slug })}
              className={`whitespace-nowrap px-4 py-2 rounded-full font-label-md text-label-md transition-all flex items-center gap-2 shadow-xs ${
                isSelected
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container-lowest hover:bg-surface-container text-on-surface border border-surface-container'
              }`}
            >
              <span>{cat.name}</span>
            </button>
          );
        })}
      </div>

      {/* Main Content Layout: Desktop Sidebar + Product Grid */}
      <div className="flex gap-space-lg items-start">
        {/* Desktop Sidebar (280px) */}
        <aside className="hidden lg:flex flex-col w-64 shrink-0 sticky top-36 bg-surface-container-lowest rounded-2xl p-5 border border-surface-container shadow-xs space-y-6">
          <div className="flex items-center justify-between pb-3 border-b border-surface-container-low">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[20px]">filter_alt</span>
              <span className="font-headline-sm text-headline-sm text-on-surface font-bold">Filters</span>
            </div>
            {(currentCategory || currentSearch || currentSort !== 'newest') && (
              <button
                onClick={() => router.push('/products')}
                className="font-label-sm text-label-sm text-secondary hover:text-primary transition-colors uppercase tracking-wider font-bold"
              >
                Reset All
              </button>
            )}
          </div>

          {/* Aisles Filter */}
          <div className="space-y-3">
            <span className="font-title-md text-title-md text-on-surface font-bold block">Aisles</span>
            <div className="space-y-1.5 font-body-md text-body-md text-on-surface-variant">
              <label
                onClick={() => updateFilters({ category: null })}
                className={`flex items-center justify-between p-2 rounded-xl cursor-pointer transition-colors ${
                  !currentCategory ? 'bg-secondary-container/20 text-primary font-bold' : 'hover:bg-surface-container-low'
                }`}
              >
                <span>All Aisles</span>
                <span className="font-label-sm text-label-sm text-outline">{total}</span>
              </label>

              {categories.map((cat) => {
                const isSelected = currentCategory === cat.slug || currentCategory === cat._id;
                return (
                  <label
                    key={cat._id}
                    onClick={() => updateFilters({ category: isSelected ? null : cat.slug })}
                    className={`flex items-center justify-between p-2 rounded-xl cursor-pointer transition-colors ${
                      isSelected ? 'bg-secondary-container/30 text-primary font-bold' : 'hover:bg-surface-container-low'
                    }`}
                  >
                    <span className="truncate max-w-[150px]">{cat.name}</span>
                    <span className="material-symbols-outlined text-[16px] text-secondary">
                      {isSelected ? 'check_circle' : 'chevron_right'}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Dietary & Assurance Badges */}
          <div className="pt-4 border-t border-surface-container-low space-y-2">
            <span className="font-title-md text-title-md text-on-surface font-bold block">Quality Assurance</span>
            <div className="space-y-2 text-xs font-medium text-on-surface-variant">
              <div className="flex items-center gap-2 text-secondary font-semibold">
                <span className="material-symbols-outlined text-[18px]">verified</span>
                <span>100% Certified Organic</span>
              </div>
              <div className="flex items-center gap-2 text-secondary font-semibold">
                <span className="material-symbols-outlined text-[18px]">eco</span>
                <span>Zero Pesticide Spray</span>
              </div>
              <div className="flex items-center gap-2 text-secondary font-semibold">
                <span className="material-symbols-outlined text-[18px]">electric_bolt</span>
                <span>Same Day Harvest Dispatch</span>
              </div>
            </div>
          </div>
        </aside>

        {/* Product Grid Area */}
        <div className="flex-1 w-full">
          {isLoading ? (
            <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-space-sm sm:gap-space-md">
              {[...Array(8)].map((_, i) => (
                <div
                  key={i}
                  className="rounded-xl bg-surface-container-lowest p-space-md border border-surface-container space-y-3 animate-pulse"
                >
                  <div className="w-full aspect-square bg-surface-container rounded-lg" />
                  <div className="h-4 bg-surface-container rounded w-3/4" />
                  <div className="h-4 bg-surface-container rounded w-1/2" />
                  <div className="h-8 bg-surface-container rounded-lg w-full mt-4" />
                </div>
              ))}
            </div>
          ) : products.length > 0 ? (
            <>
              <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-space-sm sm:gap-space-md">
                {products.map((product) => (
                  <ProductCard key={product._id} product={product} />
                ))}
              </div>

              {/* Loading More Indicator Skeletons */}
              {isLoadingMore && (
                <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-space-sm sm:gap-space-md mt-4 animate-in fade-in">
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

              {/* Sentinel trigger */}
              <div ref={sentinelRef} className="h-12 w-full flex items-center justify-center my-3">
                {isLoadingMore && (
                  <div className="flex items-center gap-2 text-primary font-label-md text-xs py-2">
                    <span className="material-symbols-outlined text-[18px] animate-spin">progress_activity</span>
                    <span>Fetching more products...</span>
                  </div>
                )}
              </div>

              {/* End of results message */}
              {!hasMore && products.length > 0 && (
                <div className="mt-8 mb-4 py-4 px-6 rounded-2xl bg-surface-container-low border border-surface-container/60 text-center flex flex-col sm:flex-row items-center justify-center gap-2 text-on-surface-variant font-body-sm text-xs sm:text-sm">
                  <span className="material-symbols-outlined text-secondary text-[20px]">verified</span>
                  <span>
                    You have reached the end of the aisle! Showing all <strong>{total || products.length}</strong> items.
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
                    <span>Load More Products</span>
                    <span className="material-symbols-outlined text-[16px]">expand_more</span>
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="bg-surface-container-lowest rounded-2xl border border-surface-container p-12 text-center my-6 shadow-xs">
              <div className="w-16 h-16 rounded-full bg-surface-container-low mx-auto flex items-center justify-center text-outline mb-4">
                <span className="material-symbols-outlined text-[32px]">search_off</span>
              </div>
              <h3 className="font-headline-sm text-headline-sm text-on-surface font-bold">
                {currentSearch ? `No products found for "${currentSearch}"` : 'No fresh items found'}
              </h3>
              <p className="font-body-md text-body-md text-on-surface-variant max-w-md mx-auto mt-2 mb-6">
                {currentSearch
                  ? `We couldn't find any products matching "${currentSearch}". Try checking your spelling or searching for simpler terms like "milk", "atta", or "oil".`
                  : "We couldn't find any products matching your current filters. Try changing keywords or resetting filters."}
              </p>
              <button
                onClick={() => router.push('/products')}
                className="bg-primary text-on-primary hover:bg-primary-container px-6 py-2.5 rounded-xl font-label-md text-label-md font-bold transition-colors shadow-sm"
              >
                Clear Search &amp; All Filters
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ProductsPage() {
  return (
    <Suspense
      fallback={
        <div className="py-24 flex flex-col items-center justify-center text-on-surface-variant">
          <span className="material-symbols-outlined text-[36px] text-primary animate-spin mb-2">
            progress_activity
          </span>
          <p className="font-label-md text-label-md">Loading fresh catalog...</p>
        </div>
      }
    >
      <ProductsCatalogContent />
    </Suspense>
  );
}
