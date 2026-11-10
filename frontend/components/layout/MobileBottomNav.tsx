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
        <span className="font-label-sm text-[10px]">Catalog</span>
      </Link>

      <button
        type="button"
        onClick={openCartDrawer}
        className="flex flex-col items-center gap-0.5 text-xs py-1 px-3 rounded-xl text-on-surface-variant font-medium relative active:scale-95 transition-transform"
      >
        <div className="relative">
          <span className="material-symbols-outlined text-[20px] text-primary">shopping_bag</span>
          {itemCount > 0 && (
            <span className="absolute -top-1.5 -right-2 bg-secondary-container text-on-secondary-container font-bold text-[9px] w-4 h-4 rounded-full flex items-center justify-center shadow-xs">
              {itemCount}
            </span>
          )}
        </div>
        <span className="font-label-sm text-[10px]">Cart</span>
      </button>

      {user ? (
        <Link
          href="/orders"
          className={`flex flex-col items-center gap-0.5 text-xs py-1 px-3 rounded-xl transition-colors ${
            pathname.startsWith('/orders') ? 'text-primary font-extrabold bg-primary/8' : 'text-on-surface-variant font-medium'
          }`}
        >
          <span className="material-symbols-outlined text-[20px]">receipt_long</span>
          <span className="font-label-sm text-[10px]">Orders</span>
        </Link>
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
