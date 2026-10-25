'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { api } from '../../lib/api';
import { Product, Category } from '../../lib/types';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';

interface SearchBarProps {
  className?: string;
  isMobile?: boolean;
  onSearchSubmitted?: () => void;
}

const POPULAR_SEARCHES = [
  'Fresh Milk',
  'Atta & Flours',
  'Amul Butter',
  'Farm Eggs',
  'Potatoes & Onions',
  'Refined Oil',
  'Basmati Rice',
  'Maggi Noodles',
  'Tea & Coffee',
];

const ANIMATED_SEARCH_KEYWORDS = [
  'rice',
  'atta',
  'milk',
  'farm eggs',
  'bread & butter',
  'paneer',
  'cooking oil',
  'maggi noodles',
  'tea & coffee',
  'fresh vegetables',
  'potatoes & onions',
  'chips & snacks',
];

const SearchBarInner: React.FC<SearchBarProps> = ({
  className = '',
  isMobile = false,
  onSearchSubmitted,
}) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const currentSearchParam = searchParams.get('search') || '';

  const { addToCart, updateQuantity, getItemQuantity } = useCart();
  const { showToast } = useToast();

  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [matchingCats, setMatchingCats] = useState<Category[]>([]);
  const [totalMatches, setTotalMatches] = useState(0);

  // Animated typewriter placeholder
  const [placeholderText, setPlaceholderText] = useState('Search "rice"');

  useEffect(() => {
    let wordIdx = 0;
    let charIdx = 0;
    let isDeleting = false;
    let timer: ReturnType<typeof setTimeout>;

    const typeStep = () => {
      const currentWord = ANIMATED_SEARCH_KEYWORDS[wordIdx];
      const prefix = 'Search "';
      const suffix = '"';

      if (!isDeleting) {
        charIdx++;
        setPlaceholderText(`${prefix}${currentWord.slice(0, charIdx)}${suffix}`);
        if (charIdx >= currentWord.length) {
          isDeleting = true;
          timer = setTimeout(typeStep, 1900); // pause when word is fully typed
          return;
        }
        timer = setTimeout(typeStep, 75); // typing speed
      } else {
        charIdx--;
        setPlaceholderText(`${prefix}${currentWord.slice(0, charIdx)}${suffix}`);
        if (charIdx <= 0) {
          isDeleting = false;
          wordIdx = (wordIdx + 1) % ANIMATED_SEARCH_KEYWORDS.length;
          timer = setTimeout(typeStep, 350); // brief pause before next word
          return;
        }
        timer = setTimeout(typeStep, 40); // deleting speed
      }
    };

    timer = setTimeout(typeStep, 600);
    return () => clearTimeout(timer);
  }, []);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Sync with URL search parameter if on products page
  useEffect(() => {
    if (currentSearchParam) {
      setQuery(currentSearchParam);
    }
  }, [currentSearchParam]);

  // Click outside listener to close dropdown
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Fetch live search results with debouncing
  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setProducts([]);
      setMatchingCats([]);
      setTotalMatches(0);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    const timeout = setTimeout(async () => {
      try {
        const [prodRes, catRes] = await Promise.allSettled([
          api.getProducts({ search: trimmed, limit: 6 }),
          api.getCategories(),
        ]);

        if (prodRes.status === 'fulfilled' && prodRes.value.success) {
          setProducts(prodRes.value.products || []);
          setTotalMatches(prodRes.value.pagination?.total || prodRes.value.products?.length || 0);
        } else {
          setProducts([]);
          setTotalMatches(0);
        }

        if (catRes.status === 'fulfilled' && catRes.value.success) {
          const lower = trimmed.toLowerCase();
          const matched = (catRes.value.categories || []).filter(
            (c: Category) =>
              c.name.toLowerCase().includes(lower) || c.slug.toLowerCase().includes(lower)
          );
          setMatchingCats(matched.slice(0, 3));
        }
      } catch (err) {
        console.error('Live search error:', err);
      } finally {
        setIsLoading(false);
      }
    }, 220);

    return () => clearTimeout(timeout);
  }, [query]);

  const executeSearch = (searchTerm: string) => {
    const term = searchTerm.trim();
    setIsOpen(false);
    inputRef.current?.blur();
    if (onSearchSubmitted) onSearchSubmitted();
    if (term) {
      router.push(`/products?search=${encodeURIComponent(term)}`);
    } else {
      router.push('/products');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    executeSearch(query);
  };

  const handleClear = () => {
    setQuery('');
    setProducts([]);
    setMatchingCats([]);
    setTotalMatches(0);
    inputRef.current?.focus();
  };

  const handleSelectPopularTag = (tag: string) => {
    setQuery(tag);
    executeSearch(tag);
  };

  const handleAddToCart = (e: React.MouseEvent, product: Product) => {
    e.stopPropagation();
    e.preventDefault();
    addToCart(product, 1);
    showToast(`Added ${product.name} to cart`, 'success');
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      {/* Search Input Form */}
      <form onSubmit={handleSubmit} className="relative w-full">
        <div className="relative flex items-center">
          {/* Search Icon */}
          <div className="absolute left-3.5 flex items-center pointer-events-none text-primary">
            <span className="material-symbols-outlined text-[20px]">search</span>
          </div>

          {/* Text Input */}
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setIsOpen(true);
            }}
            onFocus={() => setIsOpen(true)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                setIsOpen(false);
                inputRef.current?.blur();
              }
            }}
            placeholder={placeholderText}
            className={`w-full pl-10 ${query ? 'pr-20' : 'pr-12'} py-2.5 bg-surface-container-low rounded-full font-body-md text-sm sm:text-body-md text-on-surface placeholder:text-outline/70 focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary focus:shadow-md transition-all border border-surface-container/60 ${
              isMobile ? 'text-xs sm:text-sm py-2' : ''
            }`}
          />

          {/* Right Action: Clear Button and Modern Action Button */}
          <div className="absolute right-2 flex items-center gap-1.5">
            {query && (
              <button
                type="button"
                onClick={handleClear}
                className="w-6 h-6 rounded-full bg-surface-container-high hover:bg-surface-container text-on-surface-variant flex items-center justify-center transition-colors cursor-pointer"
                title="Clear search"
                aria-label="Clear search"
              >
                <span className="material-symbols-outlined text-[15px]">close</span>
              </button>
            )}

            <button
              type="submit"
              aria-label="Search catalog"
              title="Search"
              className="w-8 h-8 rounded-full bg-primary hover:bg-primary-container active:scale-95 text-on-primary flex items-center justify-center transition-all shadow-2xs cursor-pointer shrink-0"
            >
              <span className="material-symbols-outlined text-[18px]">
                {query.trim() ? 'arrow_forward' : 'search'}
              </span>
            </button>
          </div>
        </div>
      </form>

      {/* Live Dropdown Results */}
      {isOpen && (
        <div className="absolute left-0 right-0 top-full mt-2 bg-surface-container-lowest rounded-2xl shadow-2xl border border-surface-container overflow-hidden z-50 animate-in fade-in duration-150 max-h-[75vh] flex flex-col">
          {/* Case 1: When Query is Empty -> Show Popular Suggestions */}
          {!query.trim() && (
            <div className="p-4 sm:p-5 space-y-4">
              <div className="flex items-center gap-2 text-on-surface font-label-md text-label-md font-bold">
                <span className="material-symbols-outlined text-[18px] text-secondary">trending_up</span>
                <span>Trending &amp; Popular Searches</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {POPULAR_SEARCHES.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => handleSelectPopularTag(tag)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface-container-low hover:bg-secondary-container/30 hover:text-primary text-on-surface text-xs font-medium border border-surface-container transition-all"
                  >
                    <span className="material-symbols-outlined text-[14px] text-outline">search</span>
                    <span>{tag}</span>
                  </button>
                ))}
              </div>

              {/* Quick Aisle Shortcuts */}
              <div className="pt-3 border-t border-surface-container-low">
                <span className="text-xs font-bold text-on-surface-variant uppercase tracking-wider block mb-2">
                  Browse by Aisle
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setIsOpen(false);
                      router.push('/products?category=dairy-bread-eggs');
                    }}
                    className="p-2 rounded-xl bg-surface-container-low hover:bg-surface-container flex items-center gap-2 text-left text-on-surface transition-colors"
                  >
                    <span className="material-symbols-outlined text-primary text-[18px]">egg_alt</span>
                    <span className="font-semibold truncate">Dairy &amp; Eggs</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsOpen(false);
                      router.push('/products?category=fruits-vegetables');
                    }}
                    className="p-2 rounded-xl bg-surface-container-low hover:bg-surface-container flex items-center gap-2 text-left text-on-surface transition-colors"
                  >
                    <span className="material-symbols-outlined text-primary text-[18px]">nutrition</span>
                    <span className="font-semibold truncate">Fresh Veggies</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsOpen(false);
                      router.push('/products?category=atta-rice-dals');
                    }}
                    className="p-2 rounded-xl bg-surface-container-low hover:bg-surface-container flex items-center gap-2 text-left text-on-surface transition-colors"
                  >
                    <span className="material-symbols-outlined text-primary text-[18px]">grain</span>
                    <span className="font-semibold truncate">Atta &amp; Dals</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsOpen(false);
                      router.push('/products?category=snacks-munchies');
                    }}
                    className="p-2 rounded-xl bg-surface-container-low hover:bg-surface-container flex items-center gap-2 text-left text-on-surface transition-colors"
                  >
                    <span className="material-symbols-outlined text-primary text-[18px]">cookie</span>
                    <span className="font-semibold truncate">Snacks</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Case 2: Query is Entered -> Live Search Mode */}
          {query.trim() && (
            <div className="flex flex-col overflow-y-auto divide-y divide-surface-container-low">
              {/* Category Matches Pill Strip */}
              {matchingCats.length > 0 && (
                <div className="p-3 bg-surface-container-low/60 flex items-center gap-2 overflow-x-auto text-xs">
                  <span className="font-bold text-on-surface-variant shrink-0">Aisles:</span>
                  {matchingCats.map((cat) => (
                    <button
                      key={cat._id}
                      type="button"
                      onClick={() => {
                        setIsOpen(false);
                        router.push(`/products?category=${cat.slug}`);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-surface-container-lowest hover:bg-primary hover:text-on-primary text-primary border border-surface-container font-semibold transition-colors shrink-0 flex items-center gap-1"
                    >
                      <span className="material-symbols-outlined text-[14px]">category</span>
                      <span>{cat.name}</span>
                    </button>
                  ))}
                </div>
              )}

              {/* Loading State */}
              {isLoading && (
                <div className="p-6 flex items-center justify-center gap-2 text-on-surface-variant text-sm">
                  <span className="material-symbols-outlined text-[20px] text-primary animate-spin">
                    progress_activity
                  </span>
                  <span>Searching fresh catalog...</span>
                </div>
              )}

              {/* Products Results List */}
              {!isLoading && products.length > 0 && (
                <div className="p-2 space-y-1">
                  {products.map((product) => {
                    const qtyInCart = getItemQuantity(product._id);
                    const discount =
                      product.mrp > product.sellingPrice
                        ? Math.round(((product.mrp - product.sellingPrice) / product.mrp) * 100)
                        : 0;

                    return (
                      <div
                        key={product._id}
                        className="flex items-center justify-between p-2 rounded-xl hover:bg-surface-container-low transition-colors group cursor-pointer"
                        onClick={() => {
                          setIsOpen(false);
                          router.push(`/products/${product.slug}`);
                        }}
                      >
                        {/* Thumbnail & Info */}
                        <div className="flex items-center gap-3 min-w-0 flex-1 pr-3">
                          <div className="w-12 h-12 rounded-lg bg-surface-container-low border border-surface-container p-1 shrink-0 flex items-center justify-center overflow-hidden">
                            <img
                              src={
                                product.images?.[0] ||
                                'https://images.unsplash.com/photo-1542838132-92c53300491e?w=200'
                              }
                              alt={product.name}
                              className="w-full h-full object-contain group-hover:scale-105 transition-transform"
                            />
                          </div>

                          <div className="min-w-0 flex-1 text-left">
                            <h4 className="font-label-md text-label-md text-on-surface font-semibold truncate group-hover:text-primary transition-colors">
                              {product.name}
                            </h4>
                            <div className="flex items-center gap-2 text-xs text-on-surface-variant mt-0.5">
                              <span className="bg-surface-container px-1.5 py-0.2 rounded text-[11px] font-medium">
                                {product.unit}
                              </span>
                              {discount > 0 && (
                                <span className="text-secondary font-bold text-[11px]">
                                  {discount}% OFF
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Price & Cart Action */}
                        <div className="flex items-center gap-3 shrink-0" onClick={(e) => e.stopPropagation()}>
                          <div className="text-right">
                            <span className="font-label-md text-label-md font-bold text-on-surface block">
                              ₹{product.sellingPrice}
                            </span>
                            {product.mrp > product.sellingPrice && (
                              <span className="text-outline text-[11px] line-through block">
                                ₹{product.mrp}
                              </span>
                            )}
                          </div>

                          {product.stockQuantity <= 0 ? (
                            <span className="text-[11px] text-error font-bold px-2 py-1 bg-error-container/40 rounded-lg">
                              Out of Stock
                            </span>
                          ) : qtyInCart > 0 ? (
                            <div className="flex items-center bg-primary text-on-primary rounded-lg px-1.5 py-1 font-bold text-xs gap-1.5">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  updateQuantity(product._id, qtyInCart - 1);
                                }}
                                className="w-4 h-4 flex items-center justify-center hover:opacity-80"
                              >
                                -
                              </button>
                              <span>{qtyInCart}</span>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  updateQuantity(product._id, qtyInCart + 1);
                                }}
                                className="w-4 h-4 flex items-center justify-center hover:opacity-80"
                              >
                                +
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={(e) => handleAddToCart(e, product)}
                              className="px-3 py-1.5 rounded-lg bg-primary hover:bg-primary-container text-on-primary font-label-sm text-xs font-bold transition-all shadow-xs flex items-center gap-1 active:scale-95"
                            >
                              <span className="material-symbols-outlined text-[14px]">add</span>
                              <span>Add</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Empty Results State */}
              {!isLoading && products.length === 0 && (
                <div className="p-6 text-center space-y-2">
                  <div className="w-10 h-10 rounded-full bg-surface-container-low mx-auto flex items-center justify-center text-outline">
                    <span className="material-symbols-outlined text-[22px]">search_off</span>
                  </div>
                  <p className="font-label-md text-label-md text-on-surface font-semibold">
                    No results found for &ldquo;{query}&rdquo;
                  </p>
                  <p className="text-xs text-on-surface-variant max-w-xs mx-auto">
                    Try searching with broader terms like &ldquo;milk&rdquo;, &ldquo;atta&rdquo;, or &ldquo;apples&rdquo;.
                  </p>
                </div>
              )}

              {/* View All Matches Footer */}
              <button
                type="button"
                onClick={() => executeSearch(query)}
                className="p-3 bg-surface-container-low hover:bg-surface-container text-primary font-label-md text-label-md font-bold flex items-center justify-center gap-1.5 transition-colors border-t border-surface-container"
              >
                <span>
                  {totalMatches > 0
                    ? `View all ${totalMatches} products for "${query}"`
                    : `Search for "${query}" in catalog`}
                </span>
                <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export const SearchBar: React.FC<SearchBarProps> = (props) => {
  return (
    <React.Suspense
      fallback={
        <div className={`relative ${props.className || ''}`}>
          <div className="w-full h-11 bg-surface-container-low rounded-full border border-surface-container flex items-center px-4 text-outline gap-2">
            <span className="material-symbols-outlined text-[18px]">search</span>
            <span className="text-xs">Search fresh groceries...</span>
          </div>
        </div>
      }
    >
      <SearchBarInner {...props} />
    </React.Suspense>
  );
};

