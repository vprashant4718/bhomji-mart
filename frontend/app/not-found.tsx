import React from 'react';
import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="w-full min-h-[75vh] flex flex-col items-center justify-center text-center px-4 py-12">
      {/* Subtle Status Pill Badge */}
      <div className="inline-flex items-center gap-space-xs bg-surface-container-high px-space-md py-1.5 rounded-full shadow-sm mb-6">
        <span className="flex h-2 w-2 relative">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-secondary opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2 w-2 bg-secondary"></span>
        </span>
        <span className="font-label-md text-label-md text-primary font-semibold tracking-wide flex items-center gap-1">
          HTTP 404 <span className="text-outline-variant">•</span> Page Not Found
        </span>
      </div>

      {/* Centered Vector Grocery Illustration from Stitch */}
      <div className="relative w-full max-w-sm h-56 md:h-64 my-4 flex items-center justify-center">
        <div className="absolute inset-0 bg-gradient-to-b from-primary-fixed/30 via-transparent to-transparent rounded-full blur-2xl -z-10 transform scale-90"></div>
        <svg
          className="w-full h-full max-h-60"
          fill="none"
          viewBox="0 0 360 220"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Floating Dotted Path & Coordinates */}
          <path
            d="M 60 70 C 100 20, 190 25, 235 60 C 265 85, 290 130, 275 160"
            opacity="0.35"
            stroke="#14532D"
            strokeDasharray="4 6"
            strokeLinecap="round"
            strokeWidth="2"
          ></path>
          {/* Ground soft shadow */}
          <ellipse cx="180" cy="190" fill="#ECEEEC" rx="110" ry="12"></ellipse>
          <ellipse cx="160" cy="190" fill="#E1E3E1" rx="70" ry="8"></ellipse>
          {/* Tilted Wicker Market Basket */}
          <g transform="rotate(-9 160 145)">
            <ellipse cx="160" cy="120" fill="#14532D" opacity="0.12" rx="55" ry="18"></ellipse>
            <path d="M 108 120 L 122 178 C 124 186, 194 186, 198 178 L 212 120 Z" fill="#F2F4F2"></path>
            <path
              d="M 108 120 C 108 132, 212 132, 212 120 C 212 108, 108 108, 108 120 Z"
              fill="#E6E9E7"
            ></path>
            <path
              d="M 122 132 L 198 132"
              opacity="0.2"
              stroke="#14532D"
              strokeLinecap="round"
              strokeWidth="1.75"
            ></path>
            <path
              d="M 125 148 L 195 148"
              opacity="0.2"
              stroke="#14532D"
              strokeLinecap="round"
              strokeWidth="1.75"
            ></path>
            <path
              d="M 130 164 L 190 164"
              opacity="0.2"
              stroke="#14532D"
              strokeLinecap="round"
              strokeWidth="1.75"
            ></path>
            <path
              d="M 142 122 L 136 176"
              opacity="0.2"
              stroke="#14532D"
              strokeLinecap="round"
              strokeWidth="1.75"
            ></path>
            <path
              d="M 160 122 L 160 177"
              opacity="0.2"
              stroke="#14532D"
              strokeLinecap="round"
              strokeWidth="1.75"
            ></path>
            <path
              d="M 178 122 L 184 176"
              opacity="0.2"
              stroke="#14532D"
              strokeLinecap="round"
              strokeWidth="1.75"
            ></path>
            <path
              d="M 116 118 C 116 65, 204 65, 204 118"
              fill="none"
              stroke="#14532D"
              strokeLinecap="round"
              strokeWidth="3"
            ></path>
          </g>
          {/* Fresh Organic Produce Escaping */}
          <g transform="translate(230, 142)">
            <circle cx="20" cy="20" fill="#FFDAD6" r="19"></circle>
            <circle cx="20" cy="20" fill="#BA1A1A" opacity="0.88" r="18"></circle>
            <path d="M 19 3 C 19 -3, 27 -6, 29 -3 C 31 0, 24 6, 19 3 Z" fill="#2E6A41"></path>
            <path d="M 18 3 Q 16 0 17 -4" stroke="#14532D" strokeLinecap="round" strokeWidth="2"></path>
          </g>
          <g transform="translate(85, 136) rotate(38)">
            <path
              d="M 6 -1 C 2 -9, -3 -12, -7 -14"
              stroke="#006E2F"
              strokeLinecap="round"
              strokeWidth="2.5"
            ></path>
            <path
              d="M 2 0 C 12 -1, 15 6, 13 14 L 8 46 C 7 49, 4 49, 3 46 L -2 14 C -4 6, -2 1, 2 0 Z"
              fill="#F97316"
            ></path>
          </g>
        </svg>
      </div>

      {/* Main Copy */}
      <h1 className="font-headline-lg text-headline-lg text-on-surface tracking-tight mt-2 max-w-xl">
        This aisle seems to be out of stock
      </h1>
      <p className="font-body-lg text-body-lg text-on-surface-variant mt-2 max-w-md">
        The grocery shelf you are looking for may have been moved, renamed, or is currently being restocked.
      </p>

      {/* Quick Aisles Navigation */}
      <div className="flex flex-wrap items-center justify-center gap-2 mt-6 max-w-lg">
        <span className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider block w-full mb-1">
          Popular Aisles to Explore:
        </span>
        <Link
          href="/products?category=fresh-vegetables"
          className="px-3.5 py-1.5 rounded-full bg-surface-container-low hover:bg-secondary-container hover:text-on-secondary-container text-on-surface font-label-md text-label-md transition-colors border border-outline-variant/30"
        >
          Fresh Vegetables
        </Link>
        <Link
          href="/products?category=farm-fruits"
          className="px-3.5 py-1.5 rounded-full bg-surface-container-low hover:bg-secondary-container hover:text-on-secondary-container text-on-surface font-label-md text-label-md transition-colors border border-outline-variant/30"
        >
          Farm Fruits
        </Link>
        <Link
          href="/products?category=dairy-eggs"
          className="px-3.5 py-1.5 rounded-full bg-surface-container-low hover:bg-secondary-container hover:text-on-secondary-container text-on-surface font-label-md text-label-md transition-colors border border-outline-variant/30"
        >
          Dairy &amp; Breakfast
        </Link>
        <Link
          href="/products?category=atta-flours"
          className="px-3.5 py-1.5 rounded-full bg-surface-container-low hover:bg-secondary-container hover:text-on-secondary-container text-on-surface font-label-md text-label-md transition-colors border border-outline-variant/30"
        >
          Pantry Staples
        </Link>
      </div>

      {/* Primary Action CTAs */}
      <div className="flex items-center gap-space-sm mt-8">
        <Link
          href="/"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-primary hover:bg-primary-container text-on-primary font-title-md text-body-md transition-all shadow-md"
        >
          <span className="material-symbols-outlined text-[18px]">storefront</span>
          <span>Return to Storefront</span>
        </Link>
        <Link
          href="/products"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-surface-container-low hover:bg-surface-container text-on-surface font-title-md text-body-md transition-colors border border-outline-variant/30"
        >
          <span className="material-symbols-outlined text-[18px]">manage_search</span>
          <span>Browse All Catalog</span>
        </Link>
      </div>
    </div>
  );
}
