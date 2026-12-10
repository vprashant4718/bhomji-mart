import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { NotificationDrawer } from './NotificationDrawer';
import { apiGetNotifications } from '../lib/api';
import { connectAdminSocket, disconnectAdminSocket } from '../lib/socket';

export type AdminTab =
  | 'dashboard'
  | 'orders'
  | 'products'
  | 'product-edit'
  | 'categories'
  | 'discounts'
  | 'banners'
  | 'inventory'
  | 'customers'
  | 'payments'
  | 'notifications'
  | 'settings';

interface AdminLayoutProps {
  currentTab: AdminTab;
  onNavigate: (tab: AdminTab, params?: any) => void;
  children: React.ReactNode;
}

export const AdminLayout: React.FC<AdminLayoutProps> = ({
  currentTab,
  onNavigate,
  children,
}) => {
  const { user, logout } = useAuth();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [unreadCount, setUnreadCount] = useState(0);
  const [liveAlert, setLiveAlert] = useState<{ title: string; subtitle: string } | null>(null);

  useEffect(() => {
    apiGetNotifications()
      .then((res) => {
        if (res.success && res.notifications) {
          const unread = res.notifications.filter((n: any) => !n.isRead).length;
          setUnreadCount(unread);
        }
      })
      .catch(() => {});
  }, [isDrawerOpen]);

  // Connect Socket.IO when admin is authenticated
  useEffect(() => {
    if (!user) {
      disconnectAdminSocket();
      return;
    }

    const socket = connectAdminSocket();

    const handleNewNotification = () => {
      setUnreadCount((c) => c + 1);
    };

    const handleNewOrder = (payload: any) => {
      setLiveAlert({
        title: `New Order #${payload?.orderNumber || ''}`,
        subtitle: `₹${payload?.total || ''} • ${payload?.paymentMethod || 'Order'}`,
      });
      setTimeout(() => {
        setLiveAlert(null);
      }, 5000);
    };

    socket.on('notification:new', handleNewNotification);
    socket.on('order:new', handleNewOrder);

    return () => {
      socket.off('notification:new', handleNewNotification);
      socket.off('order:new', handleNewOrder);
    };
  }, [user]);

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: 'grid_view' },
    { id: 'orders', label: 'Orders', icon: 'local_shipping' },
    { id: 'products', label: 'Products', icon: 'nutrition' },
    { id: 'categories', label: 'Categories', icon: 'category' },
    { id: 'discounts', label: 'Discounts & Deals', icon: 'local_offer' },
    { id: 'banners', label: 'Hero Banners', icon: 'view_carousel' },
    { id: 'inventory', label: 'Inventory', icon: 'warehouse' },
    { id: 'customers', label: 'Customers', icon: 'groups' },
    { id: 'payments', label: 'Payments', icon: 'payments' },
    { id: 'notifications', label: 'Notifications', icon: 'notifications' },
    { id: 'settings', label: 'Settings', icon: 'settings' },
  ];

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      onNavigate('orders', { search: searchQuery.trim() });
    }
  };

  return (
    <div className="min-h-screen bg-surface font-body-md text-on-surface antialiased">
      {/* Mobile Backdrop */}
      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden animate-in fade-in"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar (Responsive Slide-in on Mobile, Fixed on Desktop) */}
      <aside
        className={`fixed left-0 top-0 h-full w-64 bg-surface-container-low z-50 flex flex-col justify-between shadow-2xl lg:shadow-[0_1px_8px_rgba(0,0,0,0.04)] transition-transform duration-300 ease-in-out ${
          isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="flex flex-col">
          {/* Brand Logo Header */}
          <div className="h-16 px-space-md flex items-center justify-between bg-surface-container-low border-b border-outline-variant/20">
            <div className="flex items-center gap-space-sm">
              <div className="w-9 h-9 rounded-lg bg-white flex items-center justify-center border border-outline-variant/30 overflow-hidden p-0.5 shadow-2xs">
                <img
                  src="/images/logo.png"
                  alt="Bhomji Mart"
                  className="w-full h-full object-contain"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = '/images/logo.png';
                  }}
                />
              </div>
              <div className="flex flex-col">
                <span className="font-title-md text-title-md text-primary tracking-tight leading-none font-bold">
                  Bhomji Mart
                </span>
                <span className="font-label-sm text-[10px] text-secondary uppercase tracking-wider mt-0.5 font-semibold">
                  Admin Console
                </span>
              </div>
            </div>

            {/* Mobile Close Button */}
            <button
              onClick={() => setIsMobileMenuOpen(false)}
              className="lg:hidden p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container"
            >
              <span className="material-symbols-outlined text-[20px]">close</span>
            </button>
          </div>

          {/* Section Heading */}
          <div className="px-space-md py-space-xs mt-2">
            <div className="font-label-sm text-[11px] text-on-surface-variant uppercase px-space-sm mb-space-xs tracking-wider font-semibold">
              Store Operations
            </div>
          </div>

          {/* Nav List */}
          <nav className="flex flex-col gap-1 px-space-md overflow-y-auto max-h-[calc(100vh-210px)]">
            {navItems.map((item) => {
              const isActive =
                currentTab === item.id ||
                (item.id === 'products' && currentTab === 'product-edit');
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    onNavigate(item.id as AdminTab);
                    setIsMobileMenuOpen(false);
                  }}
                  className={`flex items-center justify-between px-space-md py-2.5 rounded-xl font-title-md text-sm transition-all cursor-pointer text-left ${
                    isActive
                      ? 'bg-primary text-on-primary font-bold shadow-sm'
                      : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
                  }`}
                >
                  <div className="flex items-center gap-space-sm">
                    <span className="material-symbols-outlined text-[20px]">{item.icon}</span>
                    <span>{item.label}</span>
                  </div>
                  {isActive && <span className="w-1.5 h-1.5 rounded-full bg-secondary-container"></span>}
                </button>
              );
            })}
          </nav>
        </div>

        {/* User Card & Logout */}
        <div className="p-3 bg-surface-container-low flex flex-col gap-2 border-t border-outline-variant/20">
          <div className="flex items-center gap-2.5 p-2 rounded-xl bg-surface-container-lowest shadow-2xs">
            <div className="w-8 h-8 rounded-full bg-primary-container text-on-primary flex items-center justify-center font-bold text-xs uppercase shrink-0">
              {user?.name ? user.name[0].toUpperCase() : 'A'}
            </div>
            <div className="flex flex-col min-w-0 flex-1">
              <span className="font-label-md text-xs text-on-surface font-bold truncate">
                {user?.name || 'Administrator'}
              </span>
              <span className="font-body-sm text-[11px] text-on-surface-variant truncate">
                {user?.email || 'admin@bhomjimart.com'}
              </span>
            </div>
          </div>
          <button
            onClick={() => setIsLogoutModalOpen(true)}
            className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-error bg-error-container/40 hover:bg-error-container transition-colors font-label-md text-xs font-semibold cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">logout</span>
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="pl-0 lg:pl-64">
        {/* Top Header */}
        <header className="fixed top-0 left-0 lg:left-64 right-0 h-16 bg-surface-container-lowest/95 backdrop-blur-xl shadow-xs z-30 flex items-center justify-between px-4 sm:px-6 border-b border-outline-variant/20">
          <div className="flex items-center gap-3 flex-1 max-w-xl">
            {/* Mobile Hamburger Button */}
            <button
              onClick={() => setIsMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-xl hover:bg-surface-container text-on-surface-variant transition-colors"
              aria-label="Open navigation menu"
            >
              <span className="material-symbols-outlined text-[22px]">menu</span>
            </button>

            {/* Breadcrumb Context */}
            <div className="hidden sm:flex items-center gap-1.5 text-on-surface-variant font-body-sm text-xs shrink-0">
              <span className="material-symbols-outlined text-[16px] text-primary">storefront</span>
              <span className="font-semibold">Console</span>
              <span className="material-symbols-outlined text-[12px] text-outline">chevron_right</span>
              <span className="font-bold text-on-surface capitalize">
                {currentTab.replace('-', ' ')}
              </span>
            </div>

            {/* Global Search Input */}
            <form onSubmit={handleSearchSubmit} className="relative w-full ml-1 sm:ml-2">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline text-[18px]">
                search
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search orders, SKU, customer or phone..."
                className="w-full bg-surface-container-low text-on-surface placeholder:text-outline text-xs sm:text-sm pl-9 pr-3 py-2 rounded-xl focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary border border-outline-variant/20 transition-all"
              />
            </form>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Live Store Status Pill */}
            <div className="hidden md:flex items-center gap-1.5 bg-secondary-container/40 text-on-secondary-container px-3 py-1.5 rounded-full text-xs font-semibold border border-secondary-container/50">
              <span className="w-2 h-2 rounded-full bg-secondary animate-pulse"></span>
              <span>Bhomji Mart Online</span>
            </div>

            {/* Notifications Bell */}
            <button
              onClick={() => setIsDrawerOpen(true)}
              className="relative p-2 rounded-full hover:bg-surface-container transition-colors cursor-pointer text-on-surface-variant"
              title="Notifications"
            >
              <span className="material-symbols-outlined text-[20px]">notifications</span>
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 flex items-center justify-center min-w-4 h-4 px-1 rounded-full bg-error text-on-error font-label-sm text-[10px] font-bold">
                  {unreadCount}
                </span>
              )}
            </button>
          </div>
        </header>

        {/* Page Main View */}
        <main className="w-full pt-20 sm:pt-24 pb-8 sm:pb-12 px-4 sm:px-6 lg:px-8 bg-surface min-h-screen">
          {children}
        </main>
      </div>

      {/* Notification Drawer Modal */}
      <NotificationDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        onSelectOrder={(orderId) => {
          onNavigate('orders', { orderId });
        }}
      />

      {/* Sign Out Confirmation Modal */}
      {isLogoutModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in"
        >
          <div className="relative w-full max-w-md bg-surface-container-lowest rounded-3xl shadow-2xl border border-outline-variant/30 overflow-hidden animate-in zoom-in-95">
            <div className="h-1.5 w-full bg-gradient-to-r from-error via-error/80 to-amber-500" />
            <div className="p-6 sm:p-7">
              <div className="w-12 h-12 rounded-2xl bg-error-container/40 text-error flex items-center justify-center mb-4">
                <span className="material-symbols-outlined text-[26px]">logout</span>
              </div>
              <h2 className="text-xl font-title-lg font-bold text-on-surface tracking-tight">
                Sign out of your account?
              </h2>
              <p className="mt-2 text-sm text-on-surface-variant leading-relaxed">
                Are you sure you want to sign out? You may need to sign in again to access your account.
              </p>
              <div className="mt-6 flex items-center justify-end gap-3">
                <button
                  type="button"
                  disabled={isLoggingOut}
                  onClick={() => setIsLogoutModalOpen(false)}
                  className="px-5 py-2.5 rounded-full border border-outline-variant/30 hover:bg-surface-container text-on-surface text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isLoggingOut}
                  onClick={async () => {
                    setIsLoggingOut(true);
                    try {
                      await logout();
                    } finally {
                      setIsLoggingOut(false);
                      setIsLogoutModalOpen(false);
                    }
                  }}
                  className="px-6 py-2.5 rounded-full bg-error text-white hover:bg-error/90 text-xs font-bold shadow-xs transition-all active:scale-95 disabled:opacity-50 flex items-center gap-2 cursor-pointer"
                >
                  {isLoggingOut ? (
                    <>
                      <span className="inline-block w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      <span>Signing Out...</span>
                    </>
                  ) : (
                    <span>Sign Out</span>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Real-time New Order Alert */}
      {liveAlert && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-3 px-4 py-3 rounded-2xl bg-primary text-on-primary shadow-2xl border border-primary-container animate-in fade-in slide-in-from-bottom-3">
          <div className="w-8 h-8 rounded-xl bg-secondary text-on-secondary flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[18px]">notifications_active</span>
          </div>
          <div>
            <div className="text-xs font-extrabold">{liveAlert.title}</div>
            <div className="text-[11px] text-on-primary-container">{liveAlert.subtitle}</div>
          </div>
          <button
            type="button"
            onClick={() => {
              setLiveAlert(null);
              onNavigate('orders');
            }}
            className="ml-2 px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-[11px] font-bold cursor-pointer"
          >
            View
          </button>
          <button
            type="button"
            onClick={() => setLiveAlert(null)}
            className="text-on-primary/80 hover:text-on-primary cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">close</span>
          </button>
        </div>
      )}
    </div>
  );
};
