'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';

interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ErrorPage({ error, reset }: ErrorProps) {
  useEffect(() => {
    console.error('Storefront error boundary caught exception:', error);
  }, [error]);

  return (
    <div className="w-full min-h-[70vh] flex flex-col items-center justify-center text-center px-4 py-16">
      {/* Recovery Badge */}
      <div className="inline-flex items-center gap-space-xs bg-surface-container-high px-space-md py-1.5 rounded-full shadow-sm mb-6">
        <span className="material-symbols-outlined text-[18px] text-secondary">verified_user</span>
        <span className="font-label-md text-label-md text-primary font-semibold tracking-wide">
          UX Resilience Framework • Cart Saved
        </span>
      </div>

      {/* Error Icon Circle */}
      <div className="w-20 h-20 rounded-full bg-error-container/40 flex items-center justify-center text-error mb-4">
        <span className="material-symbols-outlined text-[36px]">sync_problem</span>
      </div>

      <h1 className="font-headline-lg text-headline-lg text-on-surface tracking-tight max-w-xl">
        Don&apos;t worry, your basket is safely preserved
      </h1>
      <p className="font-body-lg text-body-lg text-on-surface-variant mt-2 max-w-lg">
        We encountered a momentary glitch connecting to our Indiranagar Hub. All items in your cart are
        intact and saved to your device.
      </p>

      {/* Primary Actions */}
      <div className="flex flex-wrap items-center justify-center gap-space-sm mt-8">
        <button
          onClick={() => reset()}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-primary hover:bg-primary-container text-on-primary font-title-md text-body-md transition-all shadow-md cursor-pointer"
        >
          <span className="material-symbols-outlined text-[18px]">refresh</span>
          <span>Try Reloading</span>
        </button>

        <Link
          href="/cart"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-surface-container-low hover:bg-surface-container text-on-surface font-title-md text-body-md transition-colors border border-outline-variant/30"
        >
          <span className="material-symbols-outlined text-[18px]">shopping_bag</span>
          <span>View My Cart</span>
        </Link>

        <Link
          href="/"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-surface-container-low hover:bg-surface-container text-on-surface font-title-md text-body-md transition-colors border border-outline-variant/30"
        >
          <span className="material-symbols-outlined text-[18px]">storefront</span>
          <span>Return Home</span>
        </Link>
      </div>

      <div className="mt-8 flex items-center gap-2 text-on-surface-variant font-label-sm text-[11px]">
        <span className="w-1.5 h-1.5 rounded-full bg-secondary"></span>
        <span>Storefront Node Hub #04 Auto-Recovery Active</span>
      </div>
    </div>
  );
}
