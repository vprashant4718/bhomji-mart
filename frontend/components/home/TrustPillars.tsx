'use client';

import React from 'react';

export const TrustPillars: React.FC = () => {
  return (
    <div className="w-full space-y-8 mt-12 mb-8 sm:mb-12">
      {/* 4 Feature Cards */}
      <section className="w-full">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-space-md">
          {/* Feature 1 */}
          <div className="p-space-lg rounded-2xl bg-surface-container-lowest shadow-xs border border-surface-container flex flex-col justify-between hover:shadow-md transition-shadow">
            <div className="w-12 h-12 rounded-xl bg-secondary-container/40 text-secondary flex items-center justify-center mb-space-md">
              <span className="material-symbols-outlined text-[28px]">agriculture</span>
            </div>
            <div>
              <h3 className="font-title-md text-title-md text-on-surface font-bold mb-1">Direct from Growers</h3>
              <p className="font-body-md text-body-md text-on-surface-variant">
                Fresh morning harvest from certified organic partner orchards and family farms. Zero warehouse stockpiling.
              </p>
            </div>
            <div className="mt-space-md pt-space-xs font-label-sm text-label-sm text-secondary font-bold flex items-center gap-1">
              <span>Audited Daily</span>
              <span className="material-symbols-outlined text-[14px]">check_circle</span>
            </div>
          </div>

          {/* Feature 2 */}
          <div className="p-space-lg rounded-2xl bg-surface-container-lowest shadow-xs border border-surface-container flex flex-col justify-between hover:shadow-md transition-shadow">
            <div className="w-12 h-12 rounded-xl bg-secondary-container/40 text-secondary flex items-center justify-center mb-space-md">
              <span className="material-symbols-outlined text-[28px]">speed</span>
            </div>
            <div>
              <h3 className="font-title-md text-title-md text-on-surface font-bold mb-1">Fast Local Dispatch</h3>
              <p className="font-body-md text-body-md text-on-surface-variant">
                Temperature-controlled active cold chain delivery to your doorstep in 45 minutes or scheduled slots.
              </p>
            </div>
            <div className="mt-space-md pt-space-xs font-label-sm text-label-sm text-secondary font-bold flex items-center gap-1">
              <span>Local Express Hub Active</span>
              <span className="material-symbols-outlined text-[14px]">near_me</span>
            </div>
          </div>

          {/* Feature 3 */}
          <div className="p-space-lg rounded-2xl bg-surface-container-lowest shadow-xs border border-surface-container flex flex-col justify-between hover:shadow-md transition-shadow">
            <div className="w-12 h-12 rounded-xl bg-secondary-container/40 text-secondary flex items-center justify-center mb-space-md">
              <span className="material-symbols-outlined text-[28px]">shield_lock</span>
            </div>
            <div>
              <h3 className="font-title-md text-title-md text-on-surface font-bold mb-1">Secure Payments</h3>
              <p className="font-body-md text-body-md text-on-surface-variant">
                100% encrypted instant checkout with UPI, Credit Cards, NetBanking, and Cash on Delivery.
              </p>
            </div>
            <div className="mt-space-md pt-space-xs font-label-sm text-label-sm text-secondary font-bold flex items-center gap-1">
              <span>PCI-DSS Compliant</span>
              <span className="material-symbols-outlined text-[14px]">lock</span>
            </div>
          </div>

          {/* Feature 4 */}
          <div className="p-space-lg rounded-2xl bg-surface-container-lowest shadow-xs border border-surface-container flex flex-col justify-between hover:shadow-md transition-shadow">
            <div className="w-12 h-12 rounded-xl bg-secondary-container/40 text-secondary flex items-center justify-center mb-space-md">
              <span className="material-symbols-outlined text-[28px]">sync</span>
            </div>
            <div>
              <h3 className="font-title-md text-title-md text-on-surface font-bold mb-1">Easy Ordering</h3>
              <p className="font-body-md text-body-md text-on-surface-variant">
                One-click reorders, custom delivery instructions, plus an instant replacement guarantee.
              </p>
            </div>
            <div className="mt-space-md pt-space-xs font-label-sm text-label-sm text-secondary font-bold flex items-center gap-1">
              <span>Zero Questions Asked</span>
              <span className="material-symbols-outlined text-[14px]">thumb_up</span>
            </div>
          </div>
        </div>
      </section>

      {/* STORE LOCATOR & LIVE DISPATCH MAP STRIP */}
      <section className="w-full pb-space-lg">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-md bg-surface-container-lowest rounded-2xl p-space-md shadow-xs border border-surface-container items-center">
          <div className="lg:col-span-5 p-space-sm lg:p-space-md">
            <span className="font-label-sm text-label-sm text-secondary uppercase tracking-widest font-bold">
              Physical Hub &amp; Farm Depots
            </span>
            <h3 className="font-headline-md text-headline-md text-on-surface font-bold mt-1">
              Order pickup or live cold-chain express
            </h3>
            <p className="font-body-md text-body-md text-on-surface-variant mt-2">
              Prefer to pick up on your drive home? Order ahead and our staff will load temperature-sealed crates into your vehicle in under 2 minutes.
            </p>
            <div className="mt-space-md flex flex-col gap-2 font-body-sm text-body-sm text-on-surface">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-secondary text-[18px]">location_on</span>
                <span>Plot 42, Main Road, Local Express Fulfillment Hub</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-secondary text-[18px]">alarm</span>
                <span>Pickup Drive-Thru: 6:30 AM – 10:00 PM Daily</span>
              </div>
            </div>
          </div>
          <div className="lg:col-span-7">
            <div
              className="w-full h-56 sm:h-72 rounded-xl bg-cover bg-center shadow-inner overflow-hidden relative"
              style={{
                backgroundImage:
                  "url('https://images.unsplash.com/photo-1526778548025-fa2f459cd5c1?w=800')",
              }}
            >
              <div className="absolute inset-0 bg-primary/20 backdrop-blur-[1px] flex items-center justify-center">
                <div className="bg-surface-container-lowest/90 px-4 py-2 rounded-xl shadow-md flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary text-[20px]">pin_drop</span>
                  <span className="font-label-md text-label-md font-bold text-on-surface">Live Store Hub #04 Active</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
