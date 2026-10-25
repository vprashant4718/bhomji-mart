'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';

export const MobileBottomNav: React.FC = () => {
  const pathname = usePathname();
  const { itemCount, openCartDrawer } = useCart();
  const { user } = useAuth();

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-surface-container-lowest/95 backdrop-blur-md border-t border-surface-container px-4 py-2 flex items-center justify-around shadow-lg">
      <Link
        href="/"
        className={`flex flex-col items-center gap-0.5 text-xs ${
          pathname === '/' ? 'text-primary font-bold' : 'text-on-surface-variant font-medium'
        }`}
      >
        <span className="material-symbols-outlined text-[22px]">home</span>
        <span className="font-label-sm text-[11px]">Home</span>
      </Link>

      <Link
        href="/products"
        className={`flex flex-col items-center gap-0.5 text-xs ${
          pathname.startsWith('/products') ? 'text-primary font-bold' : 'text-on-surface-variant font-medium'
        }`}
      >
        <span className="material-symbols-outlined text-[22px]">storefront</span>
        <span className="font-label-sm text-[11px]">Catalog</span>
      </Link>

      <button
        type="button"
        onClick={openCartDrawer}
        className="flex flex-col items-center gap-0.5 text-xs text-on-surface-variant font-medium relative"
      >
        <div className="relative">
          <span className="material-symbols-outlined text-[22px] text-primary">shopping_bag</span>
          {itemCount > 0 && (
            <span className="absolute -top-1.5 -right-2 bg-secondary-container text-on-secondary-container font-bold text-[10px] w-4 h-4 rounded-full flex items-center justify-center">
              {itemCount}
            </span>
          )}
        </div>
        <span className="font-label-sm text-[11px]">Cart</span>
      </button>

      {user ? (
        <Link
          href="/orders"
          className={`flex flex-col items-center gap-0.5 text-xs ${
            pathname.startsWith('/orders') ? 'text-primary font-bold' : 'text-on-surface-variant font-medium'
          }`}
        >
          <span className="material-symbols-outlined text-[22px]">receipt_long</span>
          <span className="font-label-sm text-[11px]">Orders</span>
        </Link>
      ) : (
        <Link
          href="/login"
          className={`flex flex-col items-center gap-0.5 text-xs ${
            pathname.startsWith('/login') ? 'text-primary font-bold' : 'text-on-surface-variant font-medium'
          }`}
        >
          <span className="material-symbols-outlined text-[22px]">account_circle</span>
          <span className="font-label-sm text-[11px]">Sign In</span>
        </Link>
      )}
    </nav>
  );
};
