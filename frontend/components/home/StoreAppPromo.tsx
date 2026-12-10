'use client';

import React from 'react';

export const StoreAppPromo: React.FC = () => {
  return (
    <section className="w-full my-4 sm:my-6 rounded-3xl bg-linear-to-r from-emerald-950 via-primary to-primary-container p-6 sm:p-8 text-white relative overflow-hidden shadow-md border border-white/10 animate-in fade-in">
      {/* Decorative background shapes */}
      <div className="absolute -right-12 -bottom-12 w-64 h-64 rounded-full bg-white/5 blur-2xl pointer-events-none" />
      <div className="absolute right-1/4 -top-12 w-48 h-48 rounded-full bg-secondary-container/20 blur-xl pointer-events-none" />

      <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        {/* Left Column: App Highlights */}
        <div className="max-w-xl">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 backdrop-blur-xs text-[11px] font-bold text-white mb-2.5 border border-white/20">
            <span className="material-symbols-outlined text-[14px]">smartphone</span>
            <span>Bhomji Mart Mobile App</span>
          </div>

          <h2 className="font-headline text-xl sm:text-2xl md:text-3xl font-extrabold tracking-tight leading-tight text-white">
            Get fresh groceries delivered to your doorstep in 30–45 minutes
          </h2>

          <p className="text-xs sm:text-sm text-white/85 mt-2 leading-relaxed">
            Download our app for exclusive member promo codes, live dispatch tracking, and ₹100 instant discount on your first 3 orders with code <strong className="text-secondary-fixed font-mono">WELCOME50</strong>.
          </p>

          <div className="flex flex-wrap items-center gap-4 mt-4 text-xs font-semibold text-white/90">
            <div className="flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[18px] text-secondary-fixed">bolt</span>
              <span>Ultra-fast 45m Dispatch</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[18px] text-secondary-fixed">verified</span>
              <span>Zero Questions Replacement</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[18px] text-secondary-fixed">savings</span>
              <span>Direct Wholesale Prices</span>
            </div>
          </div>
        </div>

        {/* Right Column: Download Buttons & Scan Badge */}
        <div className="flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            {/* Google Play Button */}
            <button
              type="button"
              onClick={() => alert('Bhomji Mart Android App launching shortly on Google Play Store!')}
              className="flex items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-black/60 hover:bg-black/80 border border-white/20 backdrop-blur-md transition-all active:scale-95 cursor-pointer shadow-xs"
            >
              <span className="material-symbols-outlined text-[24px]">android</span>
              <div className="flex flex-col text-left">
                <span className="text-[9px] uppercase tracking-wider text-white/70 leading-none">Get it on</span>
                <span className="text-xs font-bold leading-tight">Google Play</span>
              </div>
            </button>

            {/* App Store Button */}
            <button
              type="button"
              onClick={() => alert('Bhomji Mart iOS App launching shortly on Apple App Store!')}
              className="flex items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-black/60 hover:bg-black/80 border border-white/20 backdrop-blur-md transition-all active:scale-95 cursor-pointer shadow-xs"
            >
              <span className="material-symbols-outlined text-[24px]">apple</span>
              <div className="flex flex-col text-left">
                <span className="text-[9px] uppercase tracking-wider text-white/70 leading-none">Download on</span>
                <span className="text-xs font-bold leading-tight">App Store</span>
              </div>
            </button>
          </div>

          <span className="text-[11px] text-white/70 font-medium">
            4.8 ★ Rated by 15,000+ local grocery shoppers
          </span>
        </div>
      </div>
    </section>
  );
};

