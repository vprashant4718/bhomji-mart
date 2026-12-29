import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import './globals.css';
import { ToastProvider } from '../context/ToastContext';
import { AuthProvider } from '../context/AuthContext';
import { LocationProvider } from '../context/LocationContext';
import { CartProvider } from '../context/CartContext';
import { ClientLayout } from '../components/layout/ClientLayout';
import { PwaInstallPrompt } from '../components/pwa/PwaInstallPrompt';

export const viewport: Viewport = {
  themeColor: '#003b1b',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export const metadata: Metadata = {
  title: 'Bhomji Mart | Fresh Local Groceries',
  description:
    'Fresh groceries delivered from regional certified organic growers right to your kitchen. Farm vegetables, dairy, pantry staples, and daily essentials with fast local dispatch.',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Bhomji Mart',
  },
  icons: {
    icon: [
      { url: '/icons/icon-192x192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512x512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: '/icons/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta name="facebook-domain-verification" content="322ljsbxhqk177dp9f29w5a8cd3qzu" />
        {/* Google Fonts: Outfit (Headlines & Prices), DM Sans (Body), and Material Symbols Outlined */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Outfit:wght@500;600;700;800&display=swap"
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
                <ClientLayout>{children}</ClientLayout>
                <PwaInstallPrompt />
              </CartProvider>
            </LocationProvider>
          </AuthProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
