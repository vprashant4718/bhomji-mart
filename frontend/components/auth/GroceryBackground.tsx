'use client';

import React from 'react';

/**
 * Beautiful, lightweight, responsive grocery background scene.
 * Contains custom SVG vector grocery items that float gently around the central card.
 * Adheres strictly to prefers-reduced-motion and keeps controls unobstructed on mobile.
 */
export const GroceryBackground: React.FC = () => {
  return (
    <div
      className="absolute inset-0 overflow-hidden pointer-events-none select-none z-0"
      aria-hidden="true"
    >
      {/* Soft ambient background gradient glow (lightweight, zero CPU overhead) */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[320px] sm:w-[600px] h-[300px] sm:h-[450px] bg-secondary-container/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-10 left-6 sm:left-10 w-48 sm:w-80 h-48 sm:h-80 bg-primary-fixed/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute top-12 right-6 sm:right-10 w-48 sm:w-96 h-48 sm:h-96 bg-primary-container/10 rounded-full blur-3xl pointer-events-none" />

      {/* 1. Tomato - Top Left (Desktop only to prevent mobile clutter & CPU lag) */}
      <div className="hidden md:block absolute top-16 left-[5%] md:left-[10%] lg:left-[14%] animate-float-1 opacity-80 sm:opacity-90 transition-transform duration-700">
        <div className="w-16 h-16 sm:w-20 sm:h-20 drop-shadow-md">
          <svg viewBox="0 0 100 100" fill="none" className="w-full h-full">
            {/* Tomato Body */}
            <circle cx="50" cy="56" r="38" fill="url(#tomato-grad)" />
            {/* Highlight */}
            <ellipse cx="40" cy="42" rx="14" ry="8" fill="#ffffff" fillOpacity="0.25" transform="rotate(-20 40 42)" />
            {/* Stem & Leaves */}
            <path d="M50 24 C50 14, 52 10, 56 6" stroke="#2d6a4f" strokeWidth="4" strokeLinecap="round" />
            <path d="M50 24 Q36 20 32 12 Q44 26 50 24" fill="#2d6a4f" />
            <path d="M50 24 Q64 20 68 12 Q56 26 50 24" fill="#2d6a4f" />
            <path d="M50 24 Q40 32 30 36 Q44 30 50 24" fill="#1b4332" />
            <path d="M50 24 Q60 32 70 36 Q56 30 50 24" fill="#1b4332" />
            <defs>
              <linearGradient id="tomato-grad" x1="20" y1="20" x2="80" y2="90" gradientUnits="userSpaceOnUse">
                <stop stopColor="#ff4d4d" />
                <stop offset="0.6" stopColor="#e61919" />
                <stop offset="1" stopColor="#b30000" />
              </linearGradient>
            </defs>
          </svg>
        </div>
      </div>

      {/* 2. Carrot - Top Right */}
      <div className="hidden md:block absolute top-20 right-[6%] md:right-[12%] lg:right-[15%] animate-float-2 opacity-80 sm:opacity-95">
        <div className="w-14 h-14 sm:w-18 sm:h-18 -rotate-12 drop-shadow-md">
          <svg viewBox="0 0 100 100" fill="none" className="w-full h-full">
            {/* Carrot Greens */}
            <path d="M68 28 Q78 12 88 10 Q74 24 66 30" fill="#2d6a4f" />
            <path d="M68 28 Q84 20 92 24 Q76 30 66 32" fill="#52b788" />
            <path d="M66 30 Q76 2 80 0 Q68 18 64 28" fill="#40916c" />
            {/* Carrot Root */}
            <path d="M66 32 C68 38 60 48 42 66 C28 80 14 92 12 90 C10 88 22 74 36 60 C54 42 64 34 66 32 Z" fill="url(#carrot-grad)" />
            {/* Ridges */}
            <path d="M54 44 Q50 48 56 50" stroke="#d9480f" strokeWidth="2" strokeLinecap="round" />
            <path d="M42 56 Q38 60 44 62" stroke="#d9480f" strokeWidth="2" strokeLinecap="round" />
            <path d="M30 68 Q28 72 34 73" stroke="#d9480f" strokeWidth="1.5" strokeLinecap="round" />
            <defs>
              <linearGradient id="carrot-grad" x1="70" y1="30" x2="10" y2="90" gradientUnits="userSpaceOnUse">
                <stop stopColor="#ff922b" />
                <stop offset="0.7" stopColor="#f76707" />
                <stop offset="1" stopColor="#d9480f" />
              </linearGradient>
            </defs>
          </svg>
        </div>
      </div>

      {/* 3. Milk Carton - Mid Left */}
      <div className="hidden md:block absolute top-[44%] left-[4%] lg:left-[8%] animate-float-curved opacity-75 sm:opacity-90">
        <div className="w-16 h-20 sm:w-20 sm:h-24 drop-shadow-lg">
          <svg viewBox="0 0 100 120" fill="none" className="w-full h-full">
            {/* Carton Gable Top */}
            <polygon points="30,30 50,14 70,30 30,30" fill="#d0ebff" />
            <polygon points="50,14 70,30 85,25 65,9" fill="#a5d8ff" />
            <rect x="42" y="8" width="16" height="6" rx="2" fill="#74c0fc" />
            {/* Carton Front Body */}
            <rect x="30" y="30" width="40" height="75" rx="4" fill="#ffffff" stroke="#e7f5ff" strokeWidth="1" />
            {/* Carton Side Perspective */}
            <polygon points="70,30 85,25 85,96 70,105" fill="#e7f5ff" />
            {/* Wave / Blue Fresh Band */}
            <path d="M30 65 Q40 60 50 65 T70 65 L70 95 L30 95 Z" fill="#339af0" />
            <polygon points="70 65 85 58 85 88 70 95" fill="#1c7ed6" />
            {/* Cow / Milk Drops Icon */}
            <circle cx="50" cy="50" r="6" fill="#74c0fc" />
            <circle cx="50" cy="80" r="4" fill="#ffffff" />
          </svg>
        </div>
      </div>

      {/* 4. Fresh Orange - Mid Right */}
      <div className="hidden md:block absolute top-[42%] right-[5%] lg:right-[9%] animate-float-3 opacity-80 sm:opacity-95">
        <div className="w-16 h-16 sm:w-20 sm:h-20 drop-shadow-md">
          <svg viewBox="0 0 100 100" fill="none" className="w-full h-full">
            {/* Orange Sphere */}
            <circle cx="50" cy="52" r="38" fill="url(#orange-grad)" />
            {/* Pores texture */}
            <circle cx="40" cy="44" r="1.5" fill="#e8590c" fillOpacity="0.4" />
            <circle cx="62" cy="48" r="1.5" fill="#e8590c" fillOpacity="0.4" />
            <circle cx="48" cy="66" r="1.5" fill="#e8590c" fillOpacity="0.4" />
            <circle cx="56" cy="38" r="1.5" fill="#e8590c" fillOpacity="0.4" />
            {/* Highlight */}
            <ellipse cx="38" cy="38" rx="12" ry="7" fill="#ffffff" fillOpacity="0.3" transform="rotate(-30 38 38)" />
            {/* Leaf */}
            <path d="M50 14 Q66 10 72 20 Q56 22 50 14" fill="#2b8a3e" />
            <defs>
              <linearGradient id="orange-grad" x1="25" y1="20" x2="75" y2="85" gradientUnits="userSpaceOnUse">
                <stop stopColor="#ffa94d" />
                <stop offset="0.6" stopColor="#fd7e14" />
                <stop offset="1" stopColor="#d9480f" />
              </linearGradient>
            </defs>
          </svg>
        </div>
      </div>

      {/* 5. Banana Bunch - Bottom Left */}
      <div className="hidden md:block absolute bottom-16 left-[6%] md:left-[11%] lg:left-[13%] animate-float-2 opacity-75 sm:opacity-90">
        <div className="w-16 h-16 sm:w-20 sm:h-20 rotate-12 drop-shadow-md">
          <svg viewBox="0 0 100 100" fill="none" className="w-full h-full">
            {/* Banana Crown */}
            <rect x="70" y="26" width="8" height="6" rx="2" fill="#5c940d" transform="rotate(35 70 26)" />
            {/* Back Banana */}
            <path d="M72 32 C60 52 38 68 16 66 C28 78 58 72 74 36 Z" fill="#ffd43b" />
            {/* Front Banana */}
            <path d="M74 30 C58 54 34 72 12 70 C24 84 56 80 76 34 Z" fill="url(#banana-grad)" />
            {/* Banana Tip */}
            <circle cx="12" cy="70" r="3" fill="#865422" />
            <defs>
              <linearGradient id="banana-grad" x1="75" y1="30" x2="20" y2="80" gradientUnits="userSpaceOnUse">
                <stop stopColor="#ffe066" />
                <stop offset="0.7" stopColor="#fab005" />
                <stop offset="1" stopColor="#e67700" />
              </linearGradient>
            </defs>
          </svg>
        </div>
      </div>

      {/* 6. Bell Pepper (Capsicum) - Bottom Right */}
      <div className="hidden md:block absolute bottom-14 right-[6%] md:right-[11%] lg:right-[14%] animate-float-1 opacity-75 sm:opacity-90">
        <div className="w-16 h-16 sm:w-20 sm:h-20 drop-shadow-md">
          <svg viewBox="0 0 100 100" fill="none" className="w-full h-full">
            {/* Pepper Lobes */}
            <path d="M30 40 C30 28 42 32 50 34 C58 32 70 28 70 40 C72 62 66 84 50 86 C34 84 28 62 30 40 Z" fill="url(#capsicum-grad)" />
            <path d="M42 34 C42 50 40 76 48 84 C38 80 32 64 34 44 C34 36 38 34 42 34 Z" fill="#2f9e44" fillOpacity="0.4" />
            {/* Stem */}
            <path d="M50 34 C50 22 54 16 58 12" stroke="#1b4332" strokeWidth="5" strokeLinecap="round" />
            {/* Highlight */}
            <ellipse cx="60" cy="48" rx="4" ry="12" fill="#ffffff" fillOpacity="0.25" transform="rotate(15 60 48)" />
            <defs>
              <linearGradient id="capsicum-grad" x1="30" y1="30" x2="70" y2="85" gradientUnits="userSpaceOnUse">
                <stop stopColor="#51cf66" />
                <stop offset="0.6" stopColor="#2b8a3e" />
                <stop offset="1" stopColor="#087f5b" />
              </linearGradient>
            </defs>
          </svg>
        </div>
      </div>

      {/* 7. Organic Bread Loaf - Top Center Accent */}
      <div className="hidden lg:block absolute top-8 left-[34%] animate-float-3 opacity-60">
        <div className="w-14 h-12 drop-shadow-sm">
          <svg viewBox="0 0 100 70" fill="none" className="w-full h-full">
            <path d="M15 50 C12 36 24 20 50 20 C76 20 88 36 85 50 C80 58 20 58 15 50 Z" fill="url(#bread-grad)" />
            {/* Score Cuts */}
            <path d="M36 28 Q40 40 42 46" stroke="#d97706" strokeWidth="3" strokeLinecap="round" />
            <path d="M50 26 Q52 40 54 46" stroke="#d97706" strokeWidth="3" strokeLinecap="round" />
            <path d="M64 28 Q64 40 66 46" stroke="#d97706" strokeWidth="3" strokeLinecap="round" />
            <defs>
              <linearGradient id="bread-grad" x1="50" y1="20" x2="50" y2="60" gradientUnits="userSpaceOnUse">
                <stop stopColor="#f59e0b" />
                <stop offset="0.7" stopColor="#d97706" />
                <stop offset="1" stopColor="#b45309" />
              </linearGradient>
            </defs>
          </svg>
        </div>
      </div>

      {/* 8. Grocery Bag Icon - Bottom Center Accent */}
      <div className="hidden lg:block absolute bottom-6 right-[33%] animate-float-curved opacity-60">
        <div className="w-14 h-14 drop-shadow-sm">
          <svg viewBox="0 0 100 100" fill="none" className="w-full h-full">
            {/* Bag Handle */}
            <path d="M38 40 C38 24 62 24 62 40" stroke="#006e2f" strokeWidth="4" fill="none" strokeLinecap="round" />
            {/* Bag Body */}
            <path d="M26 40 L74 40 L70 85 C70 88 67 90 64 90 L36 90 C33 90 30 88 30 85 Z" fill="url(#bag-grad)" />
            {/* Bhomji Mart Leaf badge on bag */}
            <circle cx="50" cy="62" r="10" fill="#ffffff" fillOpacity="0.85" />
            <path d="M48 68 C48 58 54 56 56 56 C56 62 54 68 48 68 Z" fill="#006e2f" />
            <defs>
              <linearGradient id="bag-grad" x1="25" y1="40" x2="75" y2="90" gradientUnits="userSpaceOnUse">
                <stop stopColor="#b1f2be" />
                <stop offset="1" stopColor="#6bff8f" />
              </linearGradient>
            </defs>
          </svg>
        </div>
      </div>

      {/* 9. Floating Drifting Leaves (Natural accents) */}
      <div className="hidden md:block absolute top-[28%] left-[2%] sm:left-[6%] animate-drift-leaf opacity-60">
        <svg viewBox="0 0 40 40" className="w-7 h-7 sm:w-9 sm:h-9">
          <path d="M10 30 C10 14 26 10 30 10 C30 26 16 30 10 30 Z" fill="#40916c" />
          <path d="M10 30 L26 14" stroke="#ffffff" strokeWidth="1" strokeOpacity="0.5" />
        </svg>
      </div>

      <div className="hidden md:block absolute bottom-[28%] right-[3%] sm:right-[7%] animate-drift-leaf opacity-50" style={{ animationDelay: '3.5s' }}>
        <svg viewBox="0 0 40 40" className="w-6 h-6 sm:w-8 sm:h-8 -rotate-45">
          <path d="M10 30 C10 14 26 10 30 10 C30 26 16 30 10 30 Z" fill="#52b788" />
          <path d="M10 30 L26 14" stroke="#ffffff" strokeWidth="1" strokeOpacity="0.5" />
        </svg>
      </div>
    </div>
  );
};
