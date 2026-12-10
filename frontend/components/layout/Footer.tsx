'use client';

import React, { useState } from 'react';
import Link from 'next/link';

export const Footer: React.FC = () => {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (email.trim()) {
      setSubscribed(true);
      setEmail('');
    }
  };

  return (
    <footer className="w-full bg-[#f8faf8] border-t border-outline-variant/25 mt-16 sm:mt-24">
      {/* Top Value Pillars Strip */}
      {/* <div className="w-full border-b border-outline-variant/15 bg-surface-container-lowest/90">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8 sm:py-10">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0 shadow-2xs">
                <span className="material-symbols-outlined text-[26px]">electric_bolt</span>
              </div>
              <div>
                <h4 className="text-sm font-extrabold text-on-surface leading-snug">45-Min Express Delivery</h4>
                <p className="text-[11px] text-on-surface-variant mt-0.5">Dispatched from neighborhood dark store</p>
              </div>
            </div>

            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-secondary/10 text-secondary flex items-center justify-center shrink-0 shadow-2xs">
                <span className="material-symbols-outlined text-[26px]">eco</span>
              </div>
              <div>
                <h4 className="text-sm font-extrabold text-on-surface leading-snug">100% Certified Clean</h4>
                <p className="text-[11px] text-on-surface-variant mt-0.5">Farm fresh with zero chemical spray</p>
              </div>
            </div>

            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0 shadow-2xs">
                <span className="material-symbols-outlined text-[26px]">recycling</span>
              </div>
              <div>
                <h4 className="text-sm font-extrabold text-on-surface leading-snug">Eco-Friendly Packaging</h4>
                <p className="text-[11px] text-on-surface-variant mt-0.5">Plastic-free recyclable craft crates</p>
              </div>
            </div>

            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-secondary/10 text-secondary flex items-center justify-center shrink-0 shadow-2xs">
                <span className="material-symbols-outlined text-[26px]">published_with_changes</span>
              </div>
              <div>
                <h4 className="text-sm font-extrabold text-on-surface leading-snug">Instant 60-Sec Refund</h4>
                <p className="text-[11px] text-on-surface-variant mt-0.5">No questions asked return guarantee</p>
              </div>
            </div>
          </div>
        </div>
      </div> */}

      {/* Main Footer Links & Information */}
      <div className="max-w-7xl mx-auto px-4 sm:px-8 pt-12 sm:pt-16 pb-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-12 pb-12 border-b border-outline-variant/15">
          {/* Column 1: Brand & Contact (4 Cols) */}
          <div className="lg:col-span-4 flex flex-col gap-3">
            <Link href="/" className="flex items-center gap-3 group w-max">
              <div className="h-12 w-12 rounded-2xl bg-white flex items-center justify-center shadow-xs border border-surface-container overflow-hidden p-1 group-hover:scale-105 transition-transform shrink-0">
                <img src="/images/logo.png" alt="Bhomji Mart" className="h-full w-full object-contain" />
              </div>
              <div className="flex flex-col">
                <span className="text-2xl sm:text-3xl font-black text-primary tracking-tight leading-none">
                  Bhomji Mart
                </span>
                <span className="text-[10px] text-secondary font-bold uppercase tracking-widest bg-secondary-container/30 px-2 py-0.5 rounded-full w-max mt-1">
                  Grocery Express
                </span>
              </div>
            </Link>

            <p className="text-xs text-on-surface-variant/85 leading-relaxed max-w-sm mt-1">
              Your trusted neighborhood quick-commerce grocery store. Delivering farm-fresh harvests, pure dairy, cold-pressed oils, and daily pantry staples in under 45 minutes.
            </p>

            <div className="flex flex-col gap-2 pt-2 text-xs text-on-surface-variant/90">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-secondary text-[17px] shrink-0">support_agent</span>
                <span>Helpline: <strong className="text-on-surface font-semibold">1800-246-654</strong> (7 AM – 10 PM)</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-[17px] shrink-0">mail</span>
                <span>Support: <strong className="text-on-surface font-semibold">care@bhomjimart.com</strong></span>
              </div>
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-secondary text-[17px] shrink-0">verified</span>
                <span>FSSAI License: <strong className="text-on-surface font-semibold">10022043000128</strong></span>
              </div>
            </div>
          </div>

          {/* Column 2: Fresh Aisles (2.5 Cols) */}
          <div className="lg:col-span-2 flex flex-col gap-3">
            <div className="pb-1 border-b border-primary/20 w-max">
              <h4 className="text-xs font-black uppercase tracking-widest text-primary">
                Fresh Aisles
              </h4>
            </div>
            <ul className="space-y-2 pt-1 text-xs text-on-surface-variant">
              <li>
                <Link className="hover:text-primary transition-all duration-150 hover:translate-x-1 inline-block" href="/products?category=fruits-vegetables">
                  Fresh Vegetables &amp; Fruits
                </Link>
              </li>
              <li>
                <Link className="hover:text-primary transition-all duration-150 hover:translate-x-1 inline-block" href="/products?category=dairy-bread-eggs">
                  Dairy, Milk &amp; Farm Eggs
                </Link>
              </li>
              <li>
                <Link className="hover:text-primary transition-all duration-150 hover:translate-x-1 inline-block" href="/products?category=atta-rice-dals">
                  Atta, Basmati Rice &amp; Dals
                </Link>
              </li>
              <li>
                <Link className="hover:text-primary transition-all duration-150 hover:translate-x-1 inline-block" href="/products?category=oils-masalas">
                  Cold Pressed Oils &amp; Spices
                </Link>
              </li>
              <li>
                <Link className="hover:text-primary transition-all duration-150 hover:translate-x-1 inline-block" href="/products?category=snacks-munchies">
                  Snacks, Biscuits &amp; Munchies
                </Link>
              </li>
              <li>
                <Link className="hover:text-primary transition-all duration-150 hover:translate-x-1 inline-block" href="/products?category=beverages">
                  Tea, Coffee &amp; Fruit Juices
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Customer Care (2.5 Cols) */}
          <div className="lg:col-span-2 flex flex-col gap-3">
            <div className="pb-1 border-b border-primary/20 w-max">
              <h4 className="text-xs font-black uppercase tracking-widest text-primary">
                Customer Care
              </h4>
            </div>
            <ul className="space-y-2 pt-1 text-xs text-on-surface-variant">
              <li>
                <Link className="hover:text-primary transition-all duration-150 hover:translate-x-1 inline-block" href="/orders">
                  Track Live Orders
                </Link>
              </li>
              <li>
                <Link className="hover:text-primary transition-all duration-150 hover:translate-x-1 inline-block" href="/addresses">
                  Saved Delivery Addresses
                </Link>
              </li>
              <li>
                <Link className="hover:text-primary transition-all duration-150 hover:translate-x-1 inline-block" href="/buy-again">
                  Buy Again &amp; Staples
                </Link>
              </li>
              <li>
                <Link className="hover:text-primary transition-all duration-150 hover:translate-x-1 inline-block" href="/help">
                  Help Center &amp; FAQs
                </Link>
              </li>
              <li>
                <Link className="hover:text-primary transition-all duration-150 hover:translate-x-1 inline-block" href="/help">
                  Instant Refund &amp; Returns
                </Link>
              </li>
              <li>
                <Link className="hover:text-primary transition-all duration-150 hover:translate-x-1 inline-block" href="/help">
                  Terms of Service &amp; Privacy
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4: Newsletter & Harvest Updates (4 Cols) */}
          <div className="lg:col-span-4 flex flex-col gap-3">
            <div className="pb-1 border-b border-primary/20 w-max">
              <h4 className="text-xs font-black uppercase tracking-widest text-primary">
                Weekly Harvest News
              </h4>
            </div>
            <p className="text-xs text-on-surface-variant/85 leading-relaxed pt-1">
              Subscribe for seasonal orchard harvests, exclusive farm releases, and daily instant discount coupons.
            </p>

            <form onSubmit={handleSubscribe} className="flex flex-col gap-2 mt-1">
              <div className="relative">
                <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline text-[18px]">
                  mail
                </span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email address"
                  className="w-full bg-surface-container-lowest text-on-surface placeholder:text-outline text-xs pl-9 pr-24 py-2.5 rounded-xl border border-surface-container focus:outline-none focus:ring-2 focus:ring-primary transition-all"
                />
                <button
                  type="submit"
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 px-3 py-1.5 bg-primary hover:bg-primary-container text-on-primary text-xs font-bold rounded-lg transition-colors cursor-pointer shadow-2xs"
                >
                  Subscribe
                </button>
              </div>
              {subscribed && (
                <div className="flex items-center gap-1.5 text-xs text-secondary font-semibold animate-in fade-in">
                  <span className="material-symbols-outlined text-[16px]">check_circle</span>
                  <span>Thanks for subscribing! Check your inbox soon.</span>
                </div>
              )}
            </form>

            <div className="mt-1 p-3 rounded-xl bg-surface-container-lowest border border-surface-container flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-secondary/15 text-secondary flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[20px]">verified_user</span>
              </div>
              <div className="text-[11px] text-on-surface-variant">
                <strong className="text-on-surface block font-semibold">256-Bit SSL Encrypted</strong>
                All transactions &amp; cards protected by bank-grade security.
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Bar: Copyright & Payment Badges */}
        <div className="pt-8 pb-20 md:pb-6 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-on-surface-variant/80">
          <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 text-center md:text-left text-[11px]">
            <span>&copy; {new Date().getFullYear()} Bhomji Mart Online Pvt. Ltd. All rights reserved.</span>
            <span className="hidden sm:inline">&bull;</span>
            <span>Crafted with care in India</span>
          </div>

          {/* Payment Badges */}
          <div className="flex items-center gap-1.5 flex-wrap justify-center">
            <span className="text-[10px] font-medium mr-1 text-on-surface-variant/70 uppercase tracking-wider">Payments:</span>
            <span className="px-2 py-0.5 rounded-md bg-surface-container-lowest border border-surface-container text-[10px] font-bold text-on-surface shadow-2xs">
              UPI
            </span>
            <span className="px-2 py-0.5 rounded-md bg-surface-container-lowest border border-surface-container text-[10px] font-bold text-on-surface shadow-2xs">
              GPay / PhonePe
            </span>
            <span className="px-2 py-0.5 rounded-md bg-surface-container-lowest border border-surface-container text-[10px] font-bold text-on-surface shadow-2xs">
              RuPay
            </span>
            <span className="px-2 py-0.5 rounded-md bg-surface-container-lowest border border-surface-container text-[10px] font-bold text-on-surface shadow-2xs">
              Visa / MC
            </span>
            <span className="px-2 py-0.5 rounded-md bg-surface-container-lowest border border-surface-container text-[10px] font-bold text-on-surface shadow-2xs">
              Cash on Delivery
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
};
