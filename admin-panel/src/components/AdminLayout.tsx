import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { NotificationDrawer } from './NotificationDrawer';

export type AdminTab =
  | 'dashboard'
  | 'orders'
  | 'products'
  | 'product-edit'
  | 'categories'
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
  const [searchQuery, setSearchQuery] = useState('');

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: 'grid_view' },
    { id: 'orders', label: 'Orders', icon: 'local_shipping' },
    { id: 'products', label: 'Products', icon: 'nutrition' },
    { id: 'categories', label: 'Categories', icon: 'category' },
    { id: 'inventory', label: 'Inventory', icon: 'warehouse' },
    { id: 'customers', label: 'Customers', icon: 'groups' },
    { id: 'payments', label: 'Payments', icon: 'payments' },
    { id: 'notifications', label: 'Notifications', icon: 'notifications' },
    { id: 'settings', label: 'Settings', icon: 'settings' },
  ];

  return (
    <div className="min-h-screen bg-surface font-body-md text-on-surface antialiased">
      {/* Fixed Left Sidebar */}
      <aside className="fixed left-0 top-0 h-full w-64 bg-surface-container-low z-50 flex flex-col justify-between shadow-[0_1px_8px_rgba(0,0,0,0.04)]">
        <div className="flex flex-col">
          {/* Brand Logo Header */}
          <div className="h-16 px-space-md flex items-center gap-space-sm bg-surface-container-low border-b border-outline-variant/20">
            <div className="w-9 h-9 rounded-lg bg-white flex items-center justify-center border border-outline-variant/30 overflow-hidden p-0.5 shadow-2xs">
              <img
                src="/images/logo.png"
                alt="Bhomji Mart"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="flex flex-col">
              <span className="font-title-md text-title-md text-primary tracking-tight leading-none font-bold">
                Bhomji Mart
              </span>
              <span className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider mt-0.5 font-semibold">
                Admin Console
              </span>
            </div>
          </div>

          {/* Section Heading */}
          <div className="px-space-md py-space-xs mt-2">
            <div className="font-label-sm text-label-sm text-on-surface-variant uppercase px-space-sm mb-space-xs tracking-wider">
              Store Operations
            </div>
          </div>

          {/* Nav List */}
          <nav className="flex flex-col gap-space-xs px-space-md">
            {navItems.map((item) => {
              const isActive =
                currentTab === item.id ||
                (item.id === 'products' && currentTab === 'product-edit');
              return (
                <button
                  key={item.id}
                  onClick={() => onNavigate(item.id as AdminTab)}
                  className={`flex items-center justify-between px-space-md py-2.5 rounded-lg font-title-md text-body-md transition-colors cursor-pointer text-left ${
                    isActive
                      ? 'bg-primary-container text-on-primary font-bold shadow-sm'
                      : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
                  }`}
                >
                  <div className="flex items-center gap-space-sm">
                    <span className="material-symbols-outlined text-[20px]">{item.icon}</span>
                    <span>{item.label}</span>
                  </div>
                  {isActive && <span className="w-2 h-2 rounded-full bg-secondary-fixed"></span>}
                </button>
              );
            })}
          </nav>
        </div>

        {/* User Card & Logout */}
        <div className="p-space-md bg-surface-container-low flex flex-col gap-space-sm border-t border-outline-variant/20">
          <div className="flex items-center gap-space-sm p-space-xs rounded-lg bg-surface-container-lowest shadow-[0_1px_3px_0_rgba(20,83,45,0.04)]">
            <div className="w-8 h-8 rounded-full bg-primary-fixed flex items-center justify-center text-primary font-bold text-sm">
              {user?.name ? user.name[0].toUpperCase() : 'A'}
            </div>
            <div className="flex flex-col min-w-0 flex-1">
              <span className="font-label-md text-label-md text-on-surface truncate">
                {user?.name || 'Administrator'}
              </span>
              <span className="font-body-sm text-[11px] text-on-surface-variant truncate">
                Store Ops • Admin
              </span>
            </div>
          </div>
          <button
            onClick={logout}
            className="flex items-center justify-center gap-space-xs py-2 px-space-md rounded-lg text-error bg-error-container hover:bg-surface-container-high transition-colors font-label-md text-label-md cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">logout</span>
            <span>Log Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="pl-64">
        {/* Top Header */}
        <header className="fixed top-0 left-64 right-0 h-16 bg-surface/90 backdrop-blur-xl shadow-[0_1px_8px_rgba(0,0,0,0.04)] z-40 flex items-center justify-between px-space-lg border-b border-outline-variant/20">
          <div className="flex items-center gap-space-md flex-1 max-w-xl">
            <div className="flex items-center gap-space-xs text-on-surface-variant font-body-sm text-body-sm">
              <span className="material-symbols-outlined text-[18px]">storefront</span>
              <span>Console</span>
              <span className="material-symbols-outlined text-[14px]">chevron_right</span>
              <span className="font-title-md text-title-md text-on-surface capitalize">
                {currentTab.replace('-', ' ')}
              </span>
            </div>
            <div className="relative w-full ml-space-sm">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-[18px]">
                search
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search orders, SKU, customer or transaction..."
                className="w-full bg-surface-container-lowest text-on-surface placeholder:text-outline text-body-md font-body-md pl-9 pr-4 py-1.5 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary shadow-[0_1px_3px_0_rgba(20,83,45,0.04)]"
              />
            </div>
          </div>

          <div className="flex items-center gap-space-md">
            {/* Hub Selector */}
            <div className="flex items-center gap-space-xs bg-surface-container-low px-space-md py-1.5 rounded-full border border-outline-variant/30">
              <span className="w-2 h-2 rounded-full bg-secondary animate-pulse"></span>
              <span className="font-label-md text-label-md text-on-surface">Indiranagar Hub #04</span>
              <span className="font-label-sm text-[10px] text-secondary bg-primary-fixed px-1.5 py-0.5 rounded-full font-bold">
                Online
              </span>
            </div>

            {/* Notifications Bell */}
            <button
              onClick={() => setIsDrawerOpen(true)}
              className="relative p-2 rounded-full hover:bg-surface-container transition-colors cursor-pointer text-on-surface-variant"
            >
              <span className="material-symbols-outlined text-[20px]">notifications</span>
              <span className="absolute top-1 right-1 flex items-center justify-center w-4 h-4 rounded-full bg-error text-on-error font-label-sm text-[10px]">
                3
              </span>
            </button>

            {/* Live Store Pill */}
            <div className="flex items-center gap-1.5 bg-secondary-container text-on-secondary-container px-space-sm py-1 rounded-full font-label-sm text-label-sm font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-secondary"></span>
              <span>Store Live • Hub #04</span>
            </div>
          </div>
        </header>

        {/* Page Main View */}
        <main className="w-full pt-16 bg-surface min-h-screen px-space-lg py-space-lg">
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
    </div>
  );
};
