'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '../../context/AuthContext';

interface AccountPageLayoutProps {
  title: string;
  description?: string;
  activeTab: 'profile' | 'orders' | 'buy-again' | 'addresses' | 'settings' | 'notifications' | 'help';
  children: React.ReactNode;
  rightAction?: React.ReactNode;
}

const ACCOUNT_NAV_ITEMS = [
  { id: 'profile', label: 'My Profile', href: '/profile', icon: 'person' },
  { id: 'orders', label: 'My Orders', href: '/orders', icon: 'receipt_long' },
  { id: 'buy-again', label: 'Buy Again', href: '/buy-again', icon: 'repeat' },
  { id: 'addresses', label: 'Saved Addresses', href: '/addresses', icon: 'home_pin' },
  { id: 'notifications', label: 'Notifications', href: '/notifications', icon: 'notifications' },
  { id: 'settings', label: 'Account Settings', href: '/account/settings', icon: 'settings' },
  { id: 'help', label: 'Help & FAQs', href: '/help', icon: 'help' },
];

export const AccountPageLayout: React.FC<AccountPageLayoutProps> = ({
  title,
  description,
  activeTab,
  children,
  rightAction,
}) => {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isLoading } = useAuth();

  // Guard for protected account pages
  useEffect(() => {
    if (!isLoading && !user) {
      router.replace(`/login?redirect=${encodeURIComponent(pathname)}`);
    }
  }, [user, isLoading, pathname, router]);

  if (isLoading || !user) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center text-on-surface-variant">
        <span className="material-symbols-outlined text-[36px] text-primary animate-spin mb-2">
          progress_activity
        </span>
        <p className="font-label-md text-label-md">Loading your account...</p>
      </div>
    );
  }

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-8 py-4 sm:py-6 space-y-6">
      {/* Top Breadcrumb & User Identity Strip */}
      <section className="w-full bg-surface-container-lowest rounded-3xl border border-surface-container p-5 sm:p-7 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-secondary-container text-on-secondary-container font-headline-md font-bold text-xl sm:text-2xl flex items-center justify-center uppercase shadow-xs shrink-0 ring-4 ring-secondary-container/20">
              {user.name?.charAt(0) || 'U'}
            </div>
            <div className="flex flex-col min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="font-headline-sm text-lg sm:text-2xl text-on-surface font-bold truncate">
                  {user.name}
                </h1>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-primary/10 text-primary text-[11px] font-bold shrink-0">
                  <span className="material-symbols-outlined text-[14px]">verified</span>
                  <span>Customer</span>
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-on-surface-variant mt-0.5">
                <span className="truncate">{user.email}</span>
                {user.phone && (
                  <>
                    <span>•</span>
                    <span>+91 {user.phone}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          {rightAction && <div className="self-start sm:self-auto shrink-0">{rightAction}</div>}
        </div>

        {/* Responsive Horizontal Navigation Pills */}
        <nav
          aria-label="Account navigation"
          className="mt-6 pt-5 border-t border-surface-container flex items-center gap-2 overflow-x-auto no-scrollbar pb-1"
        >
          {ACCOUNT_NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <Link
                key={item.id}
                href={item.href}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl font-label-md text-xs sm:text-sm font-semibold transition-all whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-primary text-on-primary shadow-xs'
                    : 'bg-surface-container-low hover:bg-surface-container text-on-surface-variant hover:text-on-surface'
                }`}
              >
                <span className="material-symbols-outlined text-[18px]">{item.icon}</span>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </section>

      {/* Main Page Area */}
      <main className="w-full">
        {description && (
          <div className="mb-4">
            <h2 className="text-xl sm:text-2xl font-headline-sm font-bold text-primary tracking-tight">
              {title}
            </h2>
            <p className="text-sm text-on-surface-variant mt-1">{description}</p>
          </div>
        )}
        {children}
      </main>
    </div>
  );
};
