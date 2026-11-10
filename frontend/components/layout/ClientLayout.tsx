'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { MobileBottomNav } from './MobileBottomNav';
import { CartDrawer } from '../cart/CartDrawer';
import { LocationModal } from '../location/LocationModal';
import { ToastContainer } from '../common/Toast';

export function ClientLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAuthPage =
    pathname === '/login' ||
    pathname === '/register' ||
    pathname === '/signup' ||
    pathname.startsWith('/login?') ||
    pathname.startsWith('/register?') ||
    pathname.startsWith('/signup?');

  if (isAuthPage) {
    return (
      <div className="min-h-screen w-full flex flex-col bg-surface-container-lowest">
        <main className="flex-1 w-full flex flex-col">
          {children}
        </main>
        <ToastContainer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background text-on-surface antialiased">
      {/* Sticky Stitch Top Header */}
      <Navbar />

      {/* Main Page Area - responsive top padding for fixed navbar & bottom clearance for mobile nav */}
      <main className="flex-1 w-full pt-[162px] sm:pt-[164px] md:pt-[164px] pb-20 md:pb-8 bg-surface min-h-screen">
        {children}
      </main>

      {/* Global Overlays & Drawers */}
      <CartDrawer />
      <LocationModal />
      <ToastContainer />
      <MobileBottomNav />

      {/* Stitch Footer */}
      <Footer />
    </div>
  );
}
