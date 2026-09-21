import React from 'react';
import Link from 'next/link';

export const Footer: React.FC = () => {
  return (
    <footer className="w-full bg-surface-container-low mt-space-xl border-t border-surface-container-high/60">
      {/* Trust & Local Promise Strip */}
      <div className="w-full px-4 sm:px-8 pt-space-xl pb-space-lg">
        <div className="w-full rounded-2xl bg-primary text-on-primary p-space-lg lg:p-space-xl shadow-md">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-space-lg items-center divide-y md:divide-y-0 lg:divide-x divide-primary-container">
            <div className="flex items-center gap-space-md pt-space-sm md:pt-0">
              <div className="w-12 h-12 rounded-xl bg-primary-container text-secondary-container flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[26px]">store</span>
              </div>
              <div>
                <div className="font-label-lg text-label-lg font-bold">Local Neighborhood Store</div>
                <div className="font-body-sm text-body-sm text-on-primary-container">Express Local Hub Active</div>
              </div>
            </div>

            <div className="flex items-center gap-space-md pt-space-sm md:pt-0 lg:pl-space-lg">
              <div className="w-12 h-12 rounded-xl bg-primary-container text-secondary-container flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[26px]">verified</span>
              </div>
              <div>
                <div className="font-label-lg text-label-lg font-bold">100% Certified Organic</div>
                <div className="font-body-sm text-body-sm text-on-primary-container">Zero chemical pesticides</div>
              </div>
            </div>

            <div className="flex items-center gap-space-md pt-space-sm md:pt-0 lg:pl-space-lg">
              <div className="w-12 h-12 rounded-xl bg-primary-container text-secondary-container flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[26px]">compost</span>
              </div>
              <div>
                <div className="font-label-lg text-label-lg font-bold">Zero Waste Packaging</div>
                <div className="font-body-sm text-body-sm text-on-primary-container">Plastic-free craft crates</div>
              </div>
            </div>

            <div className="flex items-center gap-space-md pt-space-sm md:pt-0 lg:pl-space-lg">
              <div className="w-12 h-12 rounded-xl bg-primary-container text-secondary-container flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[26px]">currency_exchange</span>
              </div>
              <div>
                <div className="font-label-lg text-label-lg font-bold">Instant 60-Sec Refund</div>
                <div className="font-body-sm text-body-sm text-on-primary-container">No questions return policy</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Footer Links */}
      <div className="w-full px-4 sm:px-8 py-space-xl">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-space-lg mb-space-xl">
          <div className="lg:col-span-2 flex flex-col gap-space-md pr-space-lg">
            <Link href="/" className="flex items-center gap-space-sm">
              <div className="h-9 w-9 rounded-xl bg-white flex items-center justify-center shadow-xs border border-surface-container overflow-hidden p-0.5">
                <img src="/images/logo.png" alt="Bhomji Mart" className="h-full w-full object-contain" />
              </div>
              <span className="font-headline-sm text-headline-sm text-primary font-bold">Bhomji Mart</span>
            </Link>
            <p className="font-body-md text-body-md text-on-surface-variant max-w-sm">
              Locally grown, hand-sorted produce and clean pantry essentials delivered to your doorstep in 45 minutes or scheduled at your convenience.
            </p>
            <div className="flex flex-wrap items-center gap-space-md pt-space-xs">
              <div className="flex items-center gap-space-xs font-label-sm text-label-sm text-secondary bg-surface-container px-space-sm py-1 rounded-full">
                <span className="material-symbols-outlined text-[16px]">verified</span>
                100% Certified Organic
              </div>
              <div className="flex items-center gap-space-xs font-label-sm text-label-sm text-secondary bg-surface-container px-space-sm py-1 rounded-full">
                <span className="material-symbols-outlined text-[16px]">recycling</span>
                Zero Waste Packaging
              </div>
            </div>
          </div>

          <div>
            <h4 className="font-title-md text-title-md text-on-surface mb-space-sm font-bold">Produce &amp; Aisles</h4>
            <ul className="space-y-space-xs font-body-md text-body-md text-on-surface-variant">
              <li><Link className="hover:text-primary transition-colors" href="/products?category=fresh-vegetables">Fresh Vegetables</Link></li>
              <li><Link className="hover:text-primary transition-colors" href="/products?category=farm-fruits">Seasonal Orchard Fruits</Link></li>
              <li><Link className="hover:text-primary transition-colors" href="/products?category=dairy-and-eggs">Artisanal Cheeses &amp; Milk</Link></li>
              <li><Link className="hover:text-primary transition-colors" href="/products?category=bakery-and-sourdough">Slow-Ferment Sourdough</Link></li>
              <li><Link className="hover:text-primary transition-colors" href="/products?category=oil-and-ghee">Extra Virgin Wood Pressed</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-title-md text-title-md text-on-surface mb-space-sm font-bold">Customer Care</h4>
            <ul className="space-y-space-xs font-body-md text-body-md text-on-surface-variant">
              <li><Link className="hover:text-primary transition-colors" href="/orders">Track Live Order</Link></li>
              <li><Link className="hover:text-primary transition-colors" href="/cart">Your Shopping Cart</Link></li>
              <li><Link className="hover:text-primary transition-colors" href="/profile">Addresses &amp; Profile</Link></li>
              <li><a className="hover:text-primary transition-colors" href="http://localhost:5173" target="_blank" rel="noreferrer">Store Operations Admin</a></li>
            </ul>
          </div>

          <div className="flex flex-col gap-space-sm">
            <h4 className="font-title-md text-title-md text-on-surface font-bold">Fresh Harvest News</h4>
            <p className="font-body-sm text-body-sm text-on-surface-variant">
              Receive seasonal box releases, farm harvest updates, and weekly exclusive discount codes.
            </p>
            <div className="flex flex-col gap-space-xs">
              <input
                className="w-full px-space-md py-2 bg-surface-container-lowest rounded-lg font-body-md text-body-md text-on-surface placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-primary border border-surface-container-high"
                placeholder="Enter your email"
                type="email"
              />
              <button
                className="w-full bg-primary text-on-primary font-label-md text-label-md py-2 rounded-lg hover:bg-primary-container transition-colors font-bold shadow-sm"
                type="button"
              >
                Subscribe
              </button>
            </div>
          </div>
        </div>

        {/* Bottom strip */}
        <div className="pt-space-lg border-t border-surface-container-high/50 flex flex-col md:flex-row items-center justify-between gap-space-md text-on-surface-variant font-body-sm text-body-sm">
          <div className="flex flex-wrap items-center gap-space-md">
            <span>© 2026 Bhomji Mart. All rights reserved.</span>
            <span className="hidden sm:inline">•</span>
            <span>Bhomji Mart Express Store Active</span>
          </div>
          <div className="flex items-center gap-space-md font-label-sm text-label-sm">
            <span className="text-on-surface-variant">Payment Methods: UPI • Credit &amp; Debit Cards • NetBanking • Cash on Delivery</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
