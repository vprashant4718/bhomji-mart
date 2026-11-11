'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useLocation } from '../../context/LocationContext';
import { api } from '../../lib/api';
import { SearchBar } from './SearchBar';
import { SupportModal } from './SupportModal';

export const Navbar: React.FC = () => {
  const router = useRouter();
  const { user, logout } = useAuth();
  const { itemCount, subtotal, openCartDrawer } = useCart();
  const { location, isLocationSelected, openLocationModal } = useLocation();

  const [categories, setCategories] = useState<Array<{ name: string; slug: string }>>([]);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isSupportModalOpen, setIsSupportModalOpen] = useState(false);
  const [storeName, setStoreName] = useState('Bhomji Mart');
  const [storeLogo, setStoreLogo] = useState('/images/logo.png');

  // Load real store settings (name and logo) from database
  useEffect(() => {
    api.getSettings()
      .then((res) => {
        if (res.success && res.settings) {
          if (res.settings.storeName) setStoreName(res.settings.storeName);
          if (res.settings.storeLogo) setStoreLogo(res.settings.storeLogo);
        }
      })
      .catch(() => {});
  }, []);

  // Fetch real categories from database
  useEffect(() => {
    async function loadNavCategories() {
      try {
        const res = await api.getCategories();
        if (res.success && res.categories && res.categories.length > 0) {
          setCategories(res.categories.map((c: any) => ({ name: c.name, slug: c.slug })));
        }
      } catch (err) {
        // Fallback to default
      }
    }
    loadNavCategories();
  }, []);

  // Close dropdown on click outside or Escape
  useEffect(() => {
    const handleOutside = () => setIsUserMenuOpen(false);
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsUserMenuOpen(false);
    };

    window.addEventListener('click', handleOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('click', handleOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);


  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-50 bg-surface-container-lowest shadow-[0_1px_8px_rgba(0,0,0,0.04)]">
        {/* Top notification announcement bar */}
        <div className="hidden sm:block bg-primary text-on-primary px-4 sm:px-8 text-body-sm font-body-sm">
          <div className="w-full flex items-center justify-between h-9">
            <div className="flex items-center gap-space-md">
              <span className="flex items-center gap-space-xs font-label-md text-label-md">
                <span className="material-symbols-outlined text-[16px] text-secondary-container">local_shipping</span>
                Free 2-Hour Delivery on Orders Over ₹499
              </span>
              <span className="hidden md:inline text-on-primary-container text-body-sm font-body-sm">•</span>
              <span className="hidden md:inline text-on-primary-container text-body-sm font-body-sm">
                Farm-to-fork verified organic supply
              </span>
            </div>
            <div className="flex items-center gap-space-md font-label-md text-label-md">
              <span className="flex items-center gap-space-xs">
                <span className="material-symbols-outlined text-[16px] text-secondary-container">schedule</span>
                Open today: 7:00 AM - 10:00 PM
              </span>
            </div>
          </div>
        </div>

        {/* Main Navbar */}
        <div className="h-14 sm:h-16 md:h-20 w-full px-3 sm:px-6 md:px-8 flex items-center justify-between gap-2 sm:gap-4">
          {/* Logo & Delivery Location */}
          <div className="flex items-center gap-2 sm:gap-4 shrink-0">
            <Link href="/" className="flex items-center gap-2 sm:gap-2.5 group shrink-0">
              <div className="h-9 w-9 sm:h-10 sm:w-10 md:h-11 md:w-11 rounded-xl bg-white flex items-center justify-center shadow-xs border border-surface-container overflow-hidden group-hover:scale-105 transition-transform p-0.5">
                <img
                  src={storeLogo}
                  alt={storeName}
                  className="h-full w-full object-contain"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = '/images/logo.png';
                  }}
                />
              </div>
              <div className="flex flex-col">
                <span className="font-headline text-sm sm:text-base md:text-headline-sm text-primary tracking-tight leading-none font-bold whitespace-nowrap">
                  {storeName}
                </span>
                <span className="font-label-sm text-[8px] sm:text-[9px] md:text-label-sm text-secondary leading-none uppercase tracking-widest mt-0.5 font-semibold">
                  Grocery Express
                </span>
              </div>
            </Link>

            {/* Delivering To pill */}
            <div
              onClick={(e) => {
                e.stopPropagation();
                openLocationModal();
              }}
              className="hidden md:flex items-center gap-space-xs bg-surface-container-low hover:bg-surface-container px-space-md py-space-sm rounded-full cursor-pointer transition-all border border-surface-container shadow-2xs hover:shadow-xs group"
              title="Click to change delivery location or detect current address"
            >
              <div className="w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center group-hover:bg-primary group-hover:text-on-primary transition-colors">
                <span className="material-symbols-outlined text-[16px]">location_on</span>
              </div>
              <div className="flex flex-col text-left">
                {isLocationSelected && location ? (
                  <>
                    <div className="flex items-center gap-1">
                      <span className="font-label-sm text-[10px] text-on-surface-variant font-medium leading-none">Delivering to</span>
                      {!location.isServiceable && (
                        <span className="text-[9px] bg-error-container text-on-error-container font-bold px-1.5 rounded-full leading-none">
                          Unavailable
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      className="font-label-md text-xs sm:text-label-md text-on-surface group-hover:text-primary flex items-center gap-0.5 text-left font-bold"
                    >
                      <span className="truncate max-w-[160px]">
                        {location.area || location.city}, {location.pincode}
                      </span>
                      <span className="material-symbols-outlined text-[15px] text-outline group-hover:text-primary transition-colors">
                        expand_more
                      </span>
                    </button>
                  </>
                ) : (
                  <>
                    <span className="font-label-sm text-[10px] text-secondary font-bold leading-none">Set Address</span>
                    <button
                      type="button"
                      className="font-label-md text-xs sm:text-label-md text-on-surface group-hover:text-primary flex items-center gap-0.5 text-left font-bold"
                    >
                      <span>Select delivery location</span>
                      <span className="material-symbols-outlined text-[15px] text-outline group-hover:text-primary transition-colors">
                        expand_more
                      </span>
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Desktop Search Bar */}
          <SearchBar className="flex-1 max-w-xl mx-space-md hidden md:block" />

          {/* Right Action Icons */}
          <div className="flex items-center gap-space-md">
            <Link
              href="/orders"
              className="hidden sm:flex items-center gap-space-xs font-label-md text-label-md text-on-surface-variant hover:text-primary transition-colors py-2 px-space-sm"
            >
              <span className="material-symbols-outlined text-[20px]">receipt_long</span>
              <span>My Orders</span>
            </Link>

            {/* Account / User */}
            <div className="relative" onClick={(e) => e.stopPropagation()}>
              {user ? (
                <button
                  type="button"
                  onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                  className="flex items-center gap-space-xs font-label-md text-label-md text-on-surface-variant hover:text-primary transition-colors py-2 px-space-sm"
                >
                  <div className="w-7 h-7 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center font-bold text-xs uppercase">
                    {user.name.charAt(0)}
                  </div>
                  <span className="hidden lg:inline truncate max-w-[100px]">{user.name}</span>
                  <span className="material-symbols-outlined text-[16px]">expand_more</span>
                </button>
              ) : (
                <Link
                  href="/login"
                  className="flex items-center gap-space-xs font-label-md text-label-md text-on-surface-variant hover:text-primary transition-colors py-2 px-space-sm"
                >
                  <span className="material-symbols-outlined text-[22px]">account_circle</span>
                  <span className="hidden lg:inline">Sign In</span>
                </Link>
              )}

              {/* Account Dropdown */}
              {isUserMenuOpen && user && (
                <div className="absolute right-0 mt-2 w-72 sm:w-80 bg-surface-container-lowest rounded-2xl shadow-2xl border border-surface-container py-2 animate-in fade-in z-50 overflow-hidden">
                  {/* Customer Header linking to /profile */}
                  <Link
                    href="/profile"
                    onClick={() => setIsUserMenuOpen(false)}
                    className="px-4 py-3 bg-surface-container-low/70 border-b border-surface-container flex items-center gap-3 hover:bg-surface-container transition-colors group cursor-pointer"
                  >
                    <div className="w-10 h-10 rounded-full bg-primary text-on-primary font-bold text-sm flex items-center justify-center shrink-0 uppercase shadow-xs">
                      {user.name.charAt(0)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-on-surface truncate block group-hover:text-primary transition-colors">
                          {user.name}
                        </span>
                        <span className="material-symbols-outlined text-secondary text-[16px] shrink-0" title="Verified Customer">
                          verified
                        </span>
                      </div>
                      <span className="text-[11px] text-on-surface-variant truncate block">
                        {user.email}
                      </span>
                    </div>
                    <span className="material-symbols-outlined text-[18px] text-outline group-hover:text-primary transition-colors">
                      chevron_right
                    </span>
                  </Link>

                  {/* Express Delivery Badge */}
                  <div className="mx-3 my-2 px-2.5 py-1.5 rounded-xl bg-secondary-container/20 border border-secondary/25 flex items-center gap-2 text-[11px] text-on-secondary-container font-semibold">
                    <span className="material-symbols-outlined text-[15px] text-secondary">bolt</span>
                    <span>45-Min Express Delivery Active</span>
                  </div>

                  {/* Navigation Links */}
                  <div className="py-1">
                    <Link
                      href="/orders"
                      onClick={() => setIsUserMenuOpen(false)}
                      className="flex items-start gap-3 px-4 py-2 hover:bg-surface-container-low transition-colors group cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[20px] text-primary mt-0.5 group-hover:scale-110 transition-transform">
                        receipt_long
                      </span>
                      <div className="flex flex-col">
                        <span className="text-xs font-bold text-on-surface group-hover:text-primary transition-colors">
                          My Orders &amp; Invoices
                        </span>
                        <span className="text-[11px] text-on-surface-variant">
                          Track live delivery &amp; view tax invoices
                        </span>
                      </div>
                    </Link>

                    <Link
                      href="/buy-again"
                      onClick={() => setIsUserMenuOpen(false)}
                      className="flex items-start gap-3 px-4 py-2 hover:bg-surface-container-low transition-colors group cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[20px] text-secondary mt-0.5 group-hover:scale-110 transition-transform">
                        repeat
                      </span>
                      <div className="flex flex-col">
                        <span className="text-xs font-bold text-on-surface group-hover:text-primary transition-colors">
                          Buy Again &amp; Daily Staples
                        </span>
                        <span className="text-[11px] text-on-surface-variant">
                          1-click reorder milk, bread, eggs &amp; veggies
                        </span>
                      </div>
                    </Link>

                    <Link
                      href="/addresses"
                      onClick={() => setIsUserMenuOpen(false)}
                      className="flex items-start gap-3 px-4 py-2 hover:bg-surface-container-low transition-colors group cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[20px] text-primary mt-0.5 group-hover:scale-110 transition-transform">
                        home_pin
                      </span>
                      <div className="flex flex-col">
                        <span className="text-xs font-bold text-on-surface group-hover:text-primary transition-colors">
                          Saved Delivery Addresses
                        </span>
                        <span className="text-[11px] text-on-surface-variant">
                          Manage home, office &amp; family locations
                        </span>
                      </div>
                    </Link>

                    <Link
                      href="/notifications"
                      onClick={() => setIsUserMenuOpen(false)}
                      className="flex items-start gap-3 px-4 py-2 hover:bg-surface-container-low transition-colors group cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[20px] text-amber-600 mt-0.5 group-hover:scale-110 transition-transform">
                        notifications
                      </span>
                      <div className="flex flex-col">
                        <span className="text-xs font-bold text-on-surface group-hover:text-primary transition-colors">
                          Customer Notifications
                        </span>
                        <span className="text-[11px] text-on-surface-variant">
                          Order milestones &amp; delivery updates
                        </span>
                      </div>
                    </Link>

                    <Link
                      href="/account/settings"
                      onClick={() => setIsUserMenuOpen(false)}
                      className="flex items-start gap-3 px-4 py-2 hover:bg-surface-container-low transition-colors group cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[20px] text-on-surface-variant mt-0.5 group-hover:scale-110 transition-transform">
                        settings
                      </span>
                      <div className="flex flex-col">
                        <span className="text-xs font-bold text-on-surface group-hover:text-primary transition-colors">
                          Account Settings
                        </span>
                        <span className="text-[11px] text-on-surface-variant">
                          Change password &amp; manage security
                        </span>
                      </div>
                    </Link>

                    <Link
                      href="/help"
                      onClick={() => setIsUserMenuOpen(false)}
                      className="flex items-start gap-3 px-4 py-2 hover:bg-surface-container-low transition-colors group cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[20px] text-primary mt-0.5 group-hover:scale-110 transition-transform">
                        support_agent
                      </span>
                      <div className="flex flex-col">
                        <span className="text-xs font-bold text-on-surface group-hover:text-primary transition-colors">
                          Help Center &amp; FAQs
                        </span>
                        <span className="text-[11px] text-on-surface-variant">
                          WhatsApp support, toll-free helpline &amp; FAQs
                        </span>
                      </div>
                    </Link>
                  </div>

                  {/* Sign Out Action */}
                  <div className="border-t border-surface-container px-2 pt-1.5 pb-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setIsUserMenuOpen(false);
                        logout();
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-error hover:bg-error-container/30 transition-colors text-xs font-bold text-left cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[18px]">logout</span>
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Shopping Cart Pill */}
            <button
              type="button"
              onClick={openCartDrawer}
              className="flex items-center gap-1.5 sm:gap-2 bg-primary text-on-primary hover:bg-primary-container px-2.5 sm:px-4 py-1.5 sm:py-2.5 rounded-full shadow-xs transition-all active:scale-95 shrink-0"
            >
              <span className="material-symbols-outlined text-[18px] sm:text-[20px]">shopping_bag</span>
              <div className="flex items-center gap-1">
                <span className="font-label-md text-xs sm:text-sm font-bold">₹{subtotal.toFixed(0)}</span>
                <span className="bg-secondary-container text-on-secondary-container font-label-sm text-[10px] sm:text-xs px-1.5 py-0.2 rounded-full font-bold">
                  {itemCount}
                </span>
              </div>
            </button>
          </div>
        </div>

        {/* Mobile Location Quick Bar */}
        <div
          onClick={openLocationModal}
          className="md:hidden flex items-center justify-between px-3 py-1 bg-surface-container-low border-t border-surface-container text-[11px] cursor-pointer hover:bg-surface-container transition-colors"
        >
          <div className="flex items-center gap-1.5 text-on-surface truncate min-w-0">
            <span className="material-symbols-outlined text-[15px] text-primary shrink-0">location_on</span>
            {isLocationSelected && location ? (
              <>
                <span className="text-on-surface-variant font-medium shrink-0">Delivering to:</span>
                <span className="font-bold truncate text-[11px]">{location.area || location.city}, {location.pincode}</span>
                {!location.isServiceable && (
                  <span className="text-[9px] bg-error-container text-on-error-container font-bold px-1.5 rounded-full shrink-0">
                    Unavailable
                  </span>
                )}
              </>
            ) : (
              <span className="font-bold text-[11px] text-secondary">
                Select delivery location
              </span>
            )}
          </div>
          <span className="material-symbols-outlined text-[15px] text-primary shrink-0">expand_more</span>
        </div>

        {/* Mobile Dedicated Search Bar */}
        <div className="md:hidden px-3 py-1 bg-surface-container-lowest border-t border-surface-container">
          <SearchBar isMobile className="w-full" />
        </div>

        {/* Sub-Aisles Horizontal Bar */}
        <nav className="w-full px-3 sm:px-6 md:px-8 overflow-x-auto no-scrollbar flex items-center gap-1.5 bg-surface-container-low/90 backdrop-blur-md h-9 sm:h-10 border-t border-surface-container-high/40">
          <Link
            href="/products"
            className="whitespace-nowrap px-2.5 py-0.5 rounded-full font-label-sm text-xs text-on-surface-variant hover:text-primary hover:bg-surface-container transition-colors font-medium"
          >
            All Products
          </Link>
          {categories.map((aisle) => (
            <Link
              key={aisle.slug}
              href={`/products?category=${aisle.slug}`}
              className="whitespace-nowrap px-2.5 py-0.5 rounded-full font-label-sm text-xs text-on-surface-variant hover:text-primary hover:bg-surface-container transition-colors font-medium"
            >
              {aisle.name}
            </Link>
          ))}
        </nav>
      </header>

      <SupportModal
        isOpen={isSupportModalOpen}
        onClose={() => setIsSupportModalOpen(false)}
      />
    </>
  );
};
