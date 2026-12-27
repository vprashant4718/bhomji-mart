'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { api } from '../../lib/api';
import { Product, Category, SearchSuggestionItem } from '../../lib/types';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';

interface SearchBarProps {
  className?: string;
  isMobile?: boolean;
  onSearchSubmitted?: () => void;
}

const ANIMATED_SEARCH_KEYWORDS = [
  'amul butter',
  'fresh milk',
  'chakki atta',
  'basmati rice',
  'farm eggs',
  'bread',
  'cooking oil',
  'maggi noodles',
  'tea & coffee',
  'fresh vegetables',
  'potatoes & onions',
  'sugar',
];

const RECENT_SEARCHES_KEY = 'bm_recent_searches';

const SearchBarInner: React.FC<SearchBarProps> = ({
  className = '',
  isMobile = false,
  onSearchSubmitted,
}) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const currentSearchParam = searchParams.get('search') || searchParams.get('q') || '';

  const { addToCart, updateQuantity, getItemQuantity } = useCart();
  const { showToast } = useToast();

  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Suggestions state
  const [suggestions, setSuggestions] = useState<SearchSuggestionItem[]>([]);
  const [matchingCats, setMatchingCats] = useState<{ _id: string; name: string; slug: string }[]>([]);
  const [brandSuggestions, setBrandSuggestions] = useState<string[]>([]);
  const [correctedQuery, setCorrectedQuery] = useState<string | undefined>();
  const [totalMatches, setTotalMatches] = useState(0);

  // Trending & Recent Searches
  const [trendingSearches, setTrendingSearches] = useState<{ label: string; query: string; icon?: string }[]>([
    { label: 'Fresh Milk', query: 'milk', icon: 'egg_alt' },
    { label: 'Chakki Atta', query: 'atta', icon: 'grain' },
    { label: 'Amul Butter', query: 'amul butter', icon: 'bakery_dining' },
    { label: 'Basmati Rice', query: 'basmati rice', icon: 'rice_bowl' },
    { label: 'Maggi Noodles', query: 'maggi', icon: 'ramen_dining' },
    { label: 'Cooking Oil', query: 'cooking oil', icon: 'soup_kitchen' },
    { label: 'Sugar', query: 'sugar', icon: 'cookie' },
    { label: 'Surf Excel', query: 'surf excel', icon: 'sanitizer' },
  ]);
  const [popularCategories, setPopularCategories] = useState<{ name: string; slug: string; icon?: string }[]>([
    { name: 'Dairy & Eggs', slug: 'dairy-bread-eggs', icon: 'egg_alt' },
    { name: 'Fresh Veggies', slug: 'fresh-vegetables', icon: 'nutrition' },
    { name: 'Atta & Dals', slug: 'atta-rice-dals', icon: 'grain' },
    { name: 'Snacks & Munchies', slug: 'snacks-munchies', icon: 'cookie' },
  ]);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);

  // Typewriter placeholder
  const [placeholderText, setPlaceholderText] = useState('Search "amul butter"');

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Load recent searches from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem(RECENT_SEARCHES_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setRecentSearches(parsed.slice(0, 6));
        }
      }
    } catch {}
  }, []);

  // Fetch trending searches dynamically from backend
  useEffect(() => {
    api.getTrendingSearches()
      .then((res) => {
        if (res.success) {
          if (res.trending && res.trending.length > 0) setTrendingSearches(res.trending);
          if (res.popularCategories && res.popularCategories.length > 0) setPopularCategories(res.popularCategories);
        }
      })
      .catch(() => {});
  }, []);

  // Save recent search
  const saveRecentSearch = (term: string) => {
    const clean = term.trim();
    if (!clean) return;
    try {
      const updated = [clean, ...recentSearches.filter((s) => s.toLowerCase() !== clean.toLowerCase())].slice(0, 8);
      setRecentSearches(updated);
      localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(updated));
    } catch {}
  };

  const clearRecentSearches = (e: React.MouseEvent) => {
    e.stopPropagation();
    setRecentSearches([]);
    try {
      localStorage.removeItem(RECENT_SEARCHES_KEY);
    } catch {}
  };

  const removeSingleRecent = (e: React.MouseEvent, termToRemove: string) => {
    e.stopPropagation();
    const updated = recentSearches.filter((s) => s !== termToRemove);
    setRecentSearches(updated);
    try {
      localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(updated));
    } catch {}
  };

  // Animated typewriter placeholder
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
          timer = setTimeout(typeStep, 1900);
          return;
        }
        timer = setTimeout(typeStep, 75);
      } else {
        charIdx--;
        setPlaceholderText(`${prefix}${currentWord.slice(0, charIdx)}${suffix}`);
        if (charIdx <= 0) {
          isDeleting = false;
          wordIdx = (wordIdx + 1) % ANIMATED_SEARCH_KEYWORDS.length;
          timer = setTimeout(typeStep, 350);
          return;
        }
        timer = setTimeout(typeStep, 40);
      }
    };

    timer = setTimeout(typeStep, 600);
    return () => clearTimeout(timer);
  }, []);

  // Sync with URL parameter
  useEffect(() => {
    setQuery(currentSearchParam || '');
  }, [currentSearchParam]);

  // Click outside to close
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Fetch live suggestions with debouncing and request cancellation
  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setSuggestions([]);
      setMatchingCats([]);
      setBrandSuggestions([]);
      setCorrectedQuery(undefined);
      setTotalMatches(0);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    const timeout = setTimeout(async () => {
      try {
        const res = await api.getSearchSuggestions(trimmed, 6);
        if (res.success) {
          setSuggestions(res.suggestions || []);
          setMatchingCats(res.matchingCategories || []);
          setBrandSuggestions(res.brandSuggestions || []);
          setCorrectedQuery(res.correctedQuery);
          setTotalMatches(res.suggestions?.length || 0);
        } else {
          setSuggestions([]);
          setMatchingCats([]);
          setBrandSuggestions([]);
          setCorrectedQuery(undefined);
          setTotalMatches(0);
        }
      } catch (err) {
        console.error('Live search error:', err);
      } finally {
        setIsLoading(false);
      }
    }, 250);

    return () => clearTimeout(timeout);
  }, [query]);

  const executeSearch = (searchTerm: string) => {
    const term = searchTerm.trim();
    setIsOpen(false);
    inputRef.current?.blur();
    if (term) {
      saveRecentSearch(term);
      if (onSearchSubmitted) onSearchSubmitted();
      router.push(`/products?search=${encodeURIComponent(term)}`);
    } else {
      if (onSearchSubmitted) onSearchSubmitted();
      router.push('/products');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    executeSearch(query);
  };

  const handleClear = () => {
    setQuery('');
    setSuggestions([]);
    setMatchingCats([]);
    setBrandSuggestions([]);
    setCorrectedQuery(undefined);
    setTotalMatches(0);
    inputRef.current?.focus();
  };

  const handleAddToCart = (e: React.MouseEvent, s: SearchSuggestionItem) => {
    e.stopPropagation();
    e.preventDefault();
    const minimalProduct: Product = {
      _id: s.id,
      name: s.name,
      slug: s.slug,
      category: {
        _id: '',
        name: s.categoryName || 'Grocery',
        slug: s.categorySlug || '',
      },
      images: [s.image],
      mrp: s.mrp,
      sellingPrice: s.sellingPrice,
      unit: s.unit,
      stockQuantity: s.inStock ? 50 : 0,
      isActive: true,
      isPopular: false,
      createdAt: new Date().toISOString(),
    };
    addToCart(minimalProduct, 1);
    showToast(`Added ${s.name} to cart`, 'success');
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
            type="text"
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
            autoComplete="off"
            spellCheck="false"
            className={`w-full pl-10 ${query ? 'pr-20' : 'pr-12'} py-2.5 bg-surface-container-low rounded-full font-body-md text-sm sm:text-body-md text-on-surface placeholder:text-outline/70 focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary focus:shadow-md transition-all border border-surface-container/60 ${
              isMobile ? 'text-xs sm:text-sm py-2' : ''
            }`}
          />

          {/* Right Action: Clear Button and Modern Submit Arrow */}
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
        <div className="absolute left-0 right-0 top-full mt-2 bg-surface-container-lowest rounded-2xl shadow-2xl border border-surface-container overflow-hidden z-50 animate-in fade-in duration-150 max-h-[78vh] flex flex-col">
          {/* CASE 1: Query is Empty -> Show Recent Searches & Trending */}
          {!query.trim() && (
            <div className="p-4 sm:p-5 space-y-4 overflow-y-auto">
              {/* Recent Searches (if available) */}
              {recentSearches.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-on-surface">
                    <div className="flex items-center gap-1.5 font-label-md text-xs font-bold text-on-surface-variant uppercase tracking-wider">
                      <span className="material-symbols-outlined text-[16px] text-primary">history</span>
                      <span>Recent Searches</span>
                    </div>
                    <button
                      type="button"
                      onClick={clearRecentSearches}
                      className="text-[11px] font-semibold text-secondary hover:text-primary transition-colors cursor-pointer"
                    >
                      Clear All
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {recentSearches.map((term) => (
                      <div
                        key={term}
                        onClick={() => {
                          setQuery(term);
                          executeSearch(term);
                        }}
                        className="group inline-flex items-center gap-1 px-3 py-1 rounded-full bg-surface-container-low hover:bg-surface-container text-on-surface text-xs font-medium border border-surface-container transition-all cursor-pointer shadow-2xs"
                      >
                        <span className="material-symbols-outlined text-[13px] text-outline">history</span>
                        <span>{term}</span>
                        <button
                          type="button"
                          onClick={(e) => removeSingleRecent(e, term)}
                          className="opacity-0 group-hover:opacity-100 hover:text-error transition-opacity ml-0.5"
                          title="Remove"
                        >
                          <span className="material-symbols-outlined text-[13px]">close</span>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Trending Searches */}
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 font-label-md text-xs font-bold text-on-surface-variant uppercase tracking-wider">
                  <span className="material-symbols-outlined text-[16px] text-secondary">trending_up</span>
                  <span>Trending Grocery Searches</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {trendingSearches.map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => {
                        setQuery(item.query);
                        executeSearch(item.query);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface-container-low hover:bg-primary hover:text-on-primary text-on-surface text-xs font-semibold border border-surface-container transition-all shadow-2xs cursor-pointer group"
                    >
                      <span className="material-symbols-outlined text-[14px] text-outline group-hover:text-on-primary transition-colors">
                        {item.icon || 'search'}
                      </span>
                      <span>{item.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Quick Aisle Shortcuts */}
              <div className="pt-3 border-t border-surface-container-low">
                <span className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider block mb-2">
                  Browse by Aisle
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                  {popularCategories.map((cat) => (
                    <button
                      key={cat.slug}
                      type="button"
                      onClick={() => {
                        setIsOpen(false);
                        router.push(`/products?category=${cat.slug}`);
                      }}
                      className="p-2 rounded-xl bg-surface-container-low hover:bg-surface-container flex items-center gap-2 text-left text-on-surface transition-colors cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-primary text-[18px]">
                        {cat.icon || 'storefront'}
                      </span>
                      <span className="font-semibold truncate">{cat.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* CASE 2: Query is Entered -> Live Search Mode */}
          {query.trim() && (
            <div className="flex flex-col overflow-y-auto divide-y divide-surface-container-low">
              {/* Typo Correction Banner (e.g. "Showing results for Amul Butter") */}
              {correctedQuery && correctedQuery.toLowerCase() !== query.trim().toLowerCase() && (
                <div className="px-4 py-2.5 bg-secondary-container/30 border-b border-secondary-container/40 flex items-center justify-between text-xs animate-in fade-in">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-[16px] text-secondary">spellcheck</span>
                    <span className="text-on-surface">
                      Showing results for{' '}
                      <button
                        type="button"
                        onClick={() => {
                          setQuery(correctedQuery);
                          executeSearch(correctedQuery);
                        }}
                        className="font-bold text-primary hover:underline cursor-pointer"
                      >
                        &ldquo;{correctedQuery}&rdquo;
                      </button>
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => executeSearch(query)}
                    className="text-[11px] text-on-surface-variant hover:text-primary transition-colors underline cursor-pointer"
                  >
                    Search instead for &ldquo;{query}&rdquo;
                  </button>
                </div>
              )}

              {/* Matching Aisles & Brand Shortcuts Strip */}
              {(matchingCats.length > 0 || brandSuggestions.length > 0) && (
                <div className="p-2.5 bg-surface-container-low/60 flex items-center gap-2 overflow-x-auto text-xs">
                  {matchingCats.length > 0 && (
                    <>
                      <span className="font-bold text-on-surface-variant text-[11px] shrink-0">Aisles:</span>
                      {matchingCats.map((cat) => (
                        <button
                          key={cat._id}
                          type="button"
                          onClick={() => {
                            setIsOpen(false);
                            router.push(`/products?category=${cat.slug}`);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-surface-container-lowest hover:bg-primary hover:text-on-primary text-primary border border-surface-container text-xs font-semibold transition-colors shrink-0 flex items-center gap-1 cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[13px]">storefront</span>
                          <span>{cat.name}</span>
                        </button>
                      ))}
                    </>
                  )}

                  {brandSuggestions.length > 0 && (
                    <>
                      <span className="font-bold text-on-surface-variant text-[11px] shrink-0 ml-1">Brands:</span>
                      {brandSuggestions.map((brand) => (
                        <button
                          key={brand}
                          type="button"
                          onClick={() => {
                            setQuery(brand);
                            executeSearch(brand);
                          }}
                          className="px-2 py-0.5 rounded-md bg-primary/10 hover:bg-primary hover:text-on-primary text-primary text-[11px] font-bold transition-colors shrink-0 cursor-pointer"
                        >
                          {brand}
                        </button>
                      ))}
                    </>
                  )}
                </div>
              )}

              {/* Loading State */}
              {isLoading && (
                <div className="p-6 flex items-center justify-center gap-2 text-on-surface-variant text-sm">
                  <span className="material-symbols-outlined text-[20px] text-primary animate-spin">
                    progress_activity
                  </span>
                  <span>Searching intelligent grocery catalog...</span>
                </div>
              )}

              {/* Products Results List */}
              {!isLoading && suggestions.length > 0 && (
                <div className="p-2 space-y-1">
                  {suggestions.map((item) => {
                    const qtyInCart = getItemQuantity(item.id);
                    const discount =
                      item.mrp > item.sellingPrice
                        ? Math.round(((item.mrp - item.sellingPrice) / item.mrp) * 100)
                        : 0;

                    return (
                      <div
                        key={item.id}
                        className="flex items-center justify-between p-2 rounded-xl hover:bg-surface-container-low transition-colors group cursor-pointer"
                        onClick={() => {
                          setIsOpen(false);
                          saveRecentSearch(query);
                          router.push(`/products/${item.slug}`);
                        }}
                      >
                        {/* Thumbnail & Product Details */}
                        <div className="flex items-center gap-3 min-w-0 flex-1 pr-3">
                          <div className="w-12 h-12 rounded-lg bg-surface-container-low border border-surface-container p-1 shrink-0 flex items-center justify-center overflow-hidden">
                            <img
                              src={item.image}
                              alt={item.name}
                              className="w-full h-full object-contain group-hover:scale-105 transition-transform"
                              loading="lazy"
                            />
                          </div>

                          <div className="min-w-0 flex-1 text-left">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <h4 className="font-label-md text-xs sm:text-sm text-on-surface font-semibold truncate group-hover:text-primary transition-colors">
                                {(() => {
                                  const q = query.trim().toLowerCase();
                                  const idx = q ? item.name.toLowerCase().indexOf(q) : -1;
                                  if (idx === -1) return item.name;
                                  return (
                                    <>
                                      {item.name.slice(0, idx)}
                                      <mark className="bg-primary/20 text-primary font-bold rounded-xs px-0.5">
                                        {item.name.slice(idx, idx + q.length)}
                                      </mark>
                                      {item.name.slice(idx + q.length)}
                                    </>
                                  );
                                })()}
                              </h4>
                              {item.brand && (
                                <span className="inline-block px-1.5 py-0.2 rounded bg-surface-container text-primary font-bold text-[9px] border border-surface-container-high shrink-0">
                                  {item.brand}
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-2 text-xs text-on-surface-variant mt-0.5">
                              <span className="bg-surface-container px-1.5 py-0.2 rounded text-[10px] sm:text-[11px] font-medium">
                                {item.unit}
                              </span>
                              {discount > 0 && (
                                <span className="text-secondary font-bold text-[10px] sm:text-[11px]">
                                  {discount}% OFF
                                </span>
                              )}
                              {item.categoryName && (
                                <span className="text-[10px] text-on-surface-variant/80 hidden sm:inline-block">
                                  in {item.categoryName}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Price & Add to Cart Action */}
                        <div
                          className="flex items-center gap-3 shrink-0"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="text-right">
                            <span className="font-label-md text-xs sm:text-sm font-bold text-on-surface block">
                              ₹{item.sellingPrice}
                            </span>
                            {item.mrp > item.sellingPrice && (
                              <span className="text-outline text-[10px] sm:text-[11px] line-through block">
                                ₹{item.mrp}
                              </span>
                            )}
                          </div>

                          {!item.inStock ? (
                            <span className="text-[10px] font-bold px-2 py-1 bg-error-container/40 text-error rounded-lg">
                              Out of Stock
                            </span>
                          ) : qtyInCart > 0 ? (
                            <div className="flex items-center bg-primary text-on-primary rounded-lg px-1.5 py-1 font-bold text-xs gap-1.5">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  updateQuantity(item.id, qtyInCart - 1);
                                }}
                                className="w-4 h-4 flex items-center justify-center hover:opacity-80 cursor-pointer"
                              >
                                -
                              </button>
                              <span>{qtyInCart}</span>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  updateQuantity(item.id, qtyInCart + 1);
                                }}
                                className="w-4 h-4 flex items-center justify-center hover:opacity-80 cursor-pointer"
                              >
                                +
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={(e) => handleAddToCart(e, item)}
                              className="px-3 py-1.5 rounded-lg bg-primary hover:bg-primary-container text-on-primary font-label-sm text-xs font-bold transition-all shadow-xs flex items-center gap-1 active:scale-95 cursor-pointer"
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

              {/* Empty Results State with Helpful Guidance */}
              {!isLoading && suggestions.length === 0 && (
                <div className="p-6 text-center space-y-2">
                  <div className="w-10 h-10 rounded-full bg-surface-container-low mx-auto flex items-center justify-center text-outline">
                    <span className="material-symbols-outlined text-[22px]">search_off</span>
                  </div>
                  <p className="font-label-md text-sm text-on-surface font-semibold">
                    No exact products found for &ldquo;{query}&rdquo;
                  </p>
                  <p className="text-xs text-on-surface-variant max-w-xs mx-auto leading-relaxed">
                    Try searching with Hindi/English grocery terms like &ldquo;doodh&rdquo;, &ldquo;atta&rdquo;, &ldquo;rice&rdquo;, or &ldquo;amul&rdquo;.
                  </p>
                </div>
              )}

              {/* View All Matches Footer */}
              <button
                type="button"
                onClick={() => executeSearch(query)}
                className="p-3 bg-surface-container-low hover:bg-surface-container text-primary font-label-md text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-colors border-t border-surface-container cursor-pointer"
              >
                <span>
                  {totalMatches > 0
                    ? `View all results for "${query}"`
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
