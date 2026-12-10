'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '../../context/AuthContext';

export const MobileBottomNav: React.FC = () => {
  const pathname = usePathname();
  const { user } = useAuth();

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-surface-container-lowest/95 backdrop-blur-md border-t border-surface-container px-3 pt-1.5 pb-[max(env(safe-area-inset-bottom),8px)] flex items-center justify-around shadow-[0_-2px_12px_rgba(0,0,0,0.06)]">
      <Link
        href="/"
        className={`flex flex-col items-center gap-0.5 text-xs py-1 px-3 rounded-xl transition-colors ${
          pathname === '/' ? 'text-primary font-extrabold bg-primary/8' : 'text-on-surface-variant font-medium'
        }`}
      >
        <span className="material-symbols-outlined text-[20px]">home</span>
        <span className="font-label-sm text-[10px]">Home</span>
      </Link>

      <Link
        href="/products"
        className={`flex flex-col items-center gap-0.5 text-xs py-1 px-3 rounded-xl transition-colors ${
          pathname.startsWith('/products') ? 'text-primary font-extrabold bg-primary/8' : 'text-on-surface-variant font-medium'
        }`}
      >
        <span className="material-symbols-outlined text-[20px]">storefront</span>
        <span className="font-label-sm text-[10px]">Categories</span>
      </Link>

      {user ? (
        <>
          <Link
            href="/orders"
            className={`flex flex-col items-center gap-0.5 text-xs py-1 px-3 rounded-xl transition-colors ${
              pathname.startsWith('/orders') ? 'text-primary font-extrabold bg-primary/8' : 'text-on-surface-variant font-medium'
            }`}
          >
            <span className="material-symbols-outlined text-[20px]">receipt_long</span>
            <span className="font-label-sm text-[10px]">Orders</span>
          </Link>

          <Link
            href="/profile"
            className={`flex flex-col items-center gap-0.5 text-xs py-1 px-3 rounded-xl transition-colors ${
              pathname.startsWith('/profile') || pathname.startsWith('/addresses') || pathname.startsWith('/account')
                ? 'text-primary font-extrabold bg-primary/8'
                : 'text-on-surface-variant font-medium'
            }`}
          >
            <span className="material-symbols-outlined text-[20px]">person</span>
            <span className="font-label-sm text-[10px]">Account</span>
          </Link>
        </>
      ) : (
        <Link
          href="/login"
          className={`flex flex-col items-center gap-0.5 text-xs py-1 px-3 rounded-xl transition-colors ${
            pathname.startsWith('/login') ? 'text-primary font-extrabold bg-primary/8' : 'text-on-surface-variant font-medium'
          }`}
        >
          <span className="material-symbols-outlined text-[20px]">account_circle</span>
          <span className="font-label-sm text-[10px]">Sign In</span>
        </Link>
      )}
    </nav>
  );
};
