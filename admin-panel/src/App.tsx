import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AdminLayout } from './components/AdminLayout';
import type { AdminTab } from './components/AdminLayout';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { Orders } from './pages/Orders';
import { Products } from './pages/Products';
import { ProductEdit } from './pages/ProductEdit';
import { Categories } from './pages/Categories';
import { Inventory } from './pages/Inventory';
import { Customers } from './pages/Customers';
import { Payments } from './pages/Payments';
import { Discounts } from './pages/Discounts';
import { Banners } from './pages/Banners';
import { Notifications } from './pages/Notifications';
import { Settings } from './pages/Settings';

const AdminApp: React.FC = () => {
  const { user, isLoading } = useAuth();
  const [currentTab, setCurrentTab] = useState<AdminTab>('dashboard');
  const [navParams, setNavParams] = useState<any>(null);

  const handleNavigate = (tab: AdminTab, params?: any) => {
    setCurrentTab(tab);
    setNavParams(params || null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-surface flex flex-col items-center justify-center gap-space-md">
        <div className="w-12 h-12 rounded-full border-4 border-primary-fixed border-t-primary animate-spin"></div>
        <div className="flex items-center gap-2 text-primary font-title-md font-semibold">
          <span className="material-symbols-outlined text-[20px]">storefront</span>
          <span>Connecting to Store Node...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Login onSuccess={() => setCurrentTab('dashboard')} />;
  }

  return (
    <AdminLayout currentTab={currentTab} onNavigate={handleNavigate}>
      {currentTab === 'dashboard' && <Dashboard onNavigate={handleNavigate} />}
      {currentTab === 'orders' && (
        <Orders initialOrderId={navParams?.orderId} initialSearch={navParams?.search} />
      )}
      {currentTab === 'products' && <Products onNavigate={handleNavigate} />}
      {currentTab === 'product-edit' && (
        <ProductEdit product={navParams?.product} onNavigate={handleNavigate} />
      )}
      {currentTab === 'categories' && <Categories />}
      {currentTab === 'discounts' && <Discounts />}
      {currentTab === 'banners' && <Banners />}
      {currentTab === 'inventory' && <Inventory />}
      {currentTab === 'customers' && <Customers />}
      {currentTab === 'payments' && <Payments />}
      {currentTab === 'notifications' && <Notifications onNavigate={handleNavigate} />}
      {currentTab === 'settings' && <Settings />}
    </AdminLayout>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <AdminApp />
    </AuthProvider>
  );
}
