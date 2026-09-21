import type { Metadata } from 'next';
import Script from 'next/script';
import './globals.css';
import { ToastProvider } from '../context/ToastContext';
import { AuthProvider } from '../context/AuthContext';
import { LocationProvider } from '../context/LocationContext';
import { CartProvider } from '../context/CartContext';
import { Navbar } from '../components/layout/Navbar';
import { Footer } from '../components/layout/Footer';
import { MobileBottomNav } from '../components/layout/MobileBottomNav';
import { CartDrawer } from '../components/cart/CartDrawer';
import { AuthModal } from '../components/auth/AuthModal';
import { LocationModal } from '../components/location/LocationModal';
import { ToastContainer } from '../components/common/Toast';

export const metadata: Metadata = {
  title: 'Grocery Mart | Farm & Fresh Local Grocery Express',
  description:
    'Fresh groceries delivered from regional certified organic growers right to your kitchen. Farm vegetables, dairy, pantry staples, and daily essentials with fast local dispatch.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Google Fonts: Plus Jakarta Sans, Inter, and Material Symbols Outlined from Stitch UI System */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap"
          rel="stylesheet"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&display=swap"
          rel="stylesheet"
        />

        {/* Razorpay Client Checkout SDK */}
        <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />
      </head>
      <body
        suppressHydrationWarning
        className="min-h-screen flex flex-col bg-background text-on-surface antialiased font-body-md"
      >
        <ToastProvider>
          <AuthProvider>
            <LocationProvider>
              <CartProvider>
                {/* Sticky Stitch Top Header */}
                <Navbar />

                {/* Main Page Area */}
                <main className="flex-1 w-full pt-36 sm:pt-40 bg-surface min-h-screen">
                  {children}
                </main>

                {/* Global Overlays & Drawers */}
                <CartDrawer />
                <AuthModal />
                <LocationModal />
                <ToastContainer />
                <MobileBottomNav />

                {/* Stitch Footer */}
                <Footer />
              </CartProvider>
            </LocationProvider>
          </AuthProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
