'use client';

import React from 'react';
import Link from 'next/link';

export const HeroBanner: React.FC = () => {
  return (
    <section className="w-full py-space-md lg:py-space-lg">
      <div className="relative overflow-hidden rounded-2xl bg-surface-container-low shadow-sm border border-surface-container">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-center min-h-[420px]">
          {/* Left Content */}
          <div className="lg:col-span-7 p-space-lg lg:p-space-xl flex flex-col items-start z-10">
            <div className="inline-flex items-center gap-space-xs bg-surface-container-lowest px-3 py-1.5 rounded-full shadow-xs mb-space-md border border-surface-container">
              <span className="material-symbols-outlined text-secondary text-[18px]">eco</span>
              <span className="font-label-sm text-label-sm text-on-surface uppercase tracking-wider font-bold">
                100% Certified Organic &amp; Local Growers
              </span>
            </div>

            <h1 className="font-display-lg-mobile lg:font-display-lg text-display-lg-mobile lg:text-display-lg text-primary tracking-tight font-bold mb-space-sm leading-tight">
              Fresh groceries.<br className="hidden sm:inline" />
              <span className="text-secondary">Delivered to your doorstep.</span>
            </h1>

            <p className="font-body-lg text-body-lg text-on-surface-variant max-w-xl mb-space-lg">
              Everything you need for your daily shopping, handpicked at sunrise and delivered from regional certified organic growers right to your kitchen.
            </p>

            <div className="flex flex-wrap items-center gap-space-md w-full sm:w-auto">
              <Link
                href="/products"
                className="inline-flex items-center justify-center gap-space-xs bg-primary text-on-primary font-label-lg text-label-lg px-space-lg py-3 rounded-xl shadow-md hover:bg-primary-container transition-all active:scale-[0.98]"
              >
                <span>Shop Now</span>
                <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
              </Link>
              <Link
                href="/products?isPopular=true"
                className="inline-flex items-center justify-center gap-space-xs bg-surface-container-lowest text-primary font-label-lg text-label-lg px-space-lg py-3 rounded-xl shadow-xs hover:bg-surface-container transition-all border border-surface-container"
              >
                <span className="material-symbols-outlined text-secondary text-[20px]">local_offer</span>
                <span>Browse Today's Deals</span>
              </Link>
            </div>

            {/* Trust Badges Line */}
            <div className="mt-space-lg pt-space-md flex flex-wrap items-center gap-y-2 gap-x-6 text-on-surface-variant font-body-sm text-body-sm border-t border-surface-container/60 w-full">
              <div className="flex items-center gap-1.5 font-medium">
                <span className="material-symbols-outlined text-secondary text-[18px]">electric_bolt</span>
                <span>Guaranteed 45-Min Local Dispatch</span>
              </div>
              <div className="flex items-center gap-1.5 font-medium">
                <span className="material-symbols-outlined text-secondary text-[18px]">verified_user</span>
                <span>Zero Preservatives</span>
              </div>
              <div className="flex items-center gap-1.5 font-medium">
                <span className="material-symbols-outlined text-secondary text-[18px]">restart_alt</span>
                <span>Instant Replacements</span>
              </div>
            </div>
          </div>

          {/* Right Visual Mosaic */}
          <div className="lg:col-span-5 relative h-72 sm:h-96 lg:h-full min-h-[380px] p-space-md flex items-center justify-center overflow-hidden">
            <div className="relative w-full h-full rounded-xl overflow-hidden shadow-sm">
              <img
                className="w-full h-full object-cover object-center"
                alt="Farm fresh produce composition"
                src="https://images.unsplash.com/photo-1542838132-92c53300491e?w=800"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-primary/60 via-transparent to-transparent" />

              {/* Floating Live Dispatch Badge */}
              <div className="absolute bottom-4 left-4 right-4 bg-surface-container-lowest/95 backdrop-blur-sm p-space-sm rounded-xl shadow-lg flex items-center justify-between border border-surface-container">
                <div className="flex items-center gap-space-xs">
                  <div className="w-10 h-10 rounded-lg bg-secondary-container/50 flex items-center justify-center text-secondary">
                    <span className="material-symbols-outlined text-[24px]">local_shipping</span>
                  </div>
                  <div className="flex flex-col text-left">
                    <span className="font-label-md text-label-md text-on-surface font-bold">
                      Express Local Hub
                    </span>
                    <span className="font-body-sm text-body-sm text-on-surface-variant">
                      Live cold-chain dispatching
                    </span>
                  </div>
                </div>
                <span className="bg-secondary text-on-secondary font-label-sm text-label-sm px-2.5 py-1 rounded-full font-semibold">
                  Ready
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
