import React, { useEffect, useState } from 'react';
import { apiGetAdminStats, apiUpdateOrderStatus, apiUpdateStock } from '../lib/api';
import type { AdminTab } from '../components/AdminLayout';

interface DashboardProps {
  onNavigate: (tab: AdminTab, params?: any) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ onNavigate }) => {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchStats = async () => {
    try {
      setLoading(true);
      const res = await apiGetAdminStats();
      if (res.success) {
        setStats(res.stats);
      }
    } catch (err) {
      console.error('Failed to load dashboard stats:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const handleAdvanceStatus = async (orderId: string, currentStatus: string) => {
    const nextStatusMap: Record<string, string> = {
      Pending: 'Confirmed',
      Confirmed: 'Preparing',
      Preparing: 'Out for Delivery',
      'Out for Delivery': 'Delivered',
    };
    const nextStatus = nextStatusMap[currentStatus];
    if (!nextStatus) return;

    try {
      await apiUpdateOrderStatus(orderId, nextStatus);
      fetchStats();
    } catch (err) {
      console.error(err);
    }
  };

  const handleQuickRefill = async (productId: string, currentStock: number) => {
    try {
      await apiUpdateStock(productId, currentStock + 20);
      fetchStats();
    } catch (err) {
      console.error(err);
    }
  };

  const todaySales = stats?.todaySales || 0;
  const yesterdaySales = stats?.yesterdaySales || 0;
  const salesDiffPercent =
    yesterdaySales > 0
      ? (((todaySales - yesterdaySales) / yesterdaySales) * 100).toFixed(1)
      : '+14.2';

  return (
    <div className="flex flex-col w-full gap-space-lg">
      {/* 1. HEADER & WELCOME STRIP */}
      <section className="flex flex-col xl:flex-row xl:items-center justify-between gap-space-md bg-surface-container-lowest p-space-md lg:p-space-lg rounded-xl shadow-sm border border-outline-variant/20">
        <div className="flex flex-col min-w-0">
          <div className="flex items-center gap-space-xs">
            <span className="inline-flex items-center justify-center w-2.5 h-2.5 rounded-full bg-secondary"></span>
            <span className="font-label-sm text-label-sm text-secondary uppercase tracking-widest">
              Hub Console • Live Node
            </span>
          </div>
          <h1 className="font-headline-md text-headline-md text-on-surface tracking-tight mt-0.5">
            Store Operations Control Center
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant mt-0.5 max-w-2xl">
            Live overview for <span className="text-on-surface font-title-md">Indiranagar Hub #04</span>.
            All delivery fleets and cold-chain zones are currently operating within standard SLA.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-space-xs sm:gap-space-sm pt-2 xl:pt-0">
          {/* Live Sync Pill */}
          <div className="flex items-center gap-1.5 px-space-sm py-1.5 rounded-lg bg-surface-container text-on-surface-variant font-label-md text-label-md shadow-xs">
            <span className="material-symbols-outlined text-[16px] text-secondary">schedule</span>
            <span>Today, Live</span>
            <span className="w-1 h-1 rounded-full bg-outline"></span>
            <span className="text-secondary font-label-sm text-label-sm uppercase tracking-wide">
              Live sync
            </span>
          </div>

          {/* Quick Actions */}
          <button
            onClick={() => onNavigate('orders')}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface font-title-md text-body-sm transition-colors shadow-xs cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">receipt_long</span>
            <span>View Orders</span>
          </button>
          <button
            onClick={() => onNavigate('categories')}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-surface-container-low hover:bg-surface-container text-primary-container font-title-md text-body-sm transition-colors shadow-xs cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">create_new_folder</span>
            <span>+ Add Category</span>
          </button>
          <button
            onClick={() => onNavigate('product-edit')}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-primary hover:bg-primary-container text-on-primary font-title-md text-body-sm transition-colors shadow-md cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">add_box</span>
            <span>+ Add Product</span>
          </button>
        </div>
      </section>

      {/* 2. TOP SUMMARY METRIC CARDS (4-COLUMN GRID) */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-space-md">
        {/* Metric 1: Today's Sales */}
        <div className="flex flex-col justify-between bg-surface-container-lowest p-space-md rounded-xl shadow-sm hover:shadow-md transition-shadow relative overflow-hidden group border border-outline-variant/20">
          <div className="absolute -right-6 -bottom-6 w-24 h-24 rounded-full bg-primary-fixed/20 pointer-events-none group-hover:scale-110 transition-transform"></div>
          <div className="flex items-start justify-between">
            <div className="flex flex-col">
              <span className="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">
                Today's Sales
              </span>
              <span className="font-headline-lg text-headline-lg text-on-surface mt-1 tracking-tight">
                ₹{loading ? '...' : todaySales.toLocaleString()}
              </span>
            </div>
            <div className="w-10 h-10 rounded-lg bg-primary-fixed/40 flex items-center justify-center text-primary">
              <span className="material-symbols-outlined text-[22px]">payments</span>
            </div>
          </div>
          <div className="flex items-center gap-1.5 mt-space-sm pt-space-xs">
            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-secondary-container text-on-secondary-container font-label-sm text-label-sm">
              <span className="material-symbols-outlined text-[14px]">trending_up</span>
              {Number(salesDiffPercent) >= 0 ? `+${salesDiffPercent}%` : `${salesDiffPercent}%`}
            </span>
            <span className="font-body-sm text-body-sm text-on-surface-variant truncate">vs yesterday</span>
          </div>
        </div>

        {/* Metric 2: Today's Orders */}
        <div className="flex flex-col justify-between bg-surface-container-lowest p-space-md rounded-xl shadow-sm hover:shadow-md transition-shadow relative overflow-hidden group border border-outline-variant/20">
          <div className="absolute -right-6 -bottom-6 w-24 h-24 rounded-full bg-secondary-container/20 pointer-events-none group-hover:scale-110 transition-transform"></div>
          <div className="flex items-start justify-between">
            <div className="flex flex-col">
              <span className="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">
                Today's Orders
              </span>
              <span className="font-headline-lg text-headline-lg text-on-surface mt-1 tracking-tight">
                {loading ? '...' : stats?.todayOrderCount ?? 0}
              </span>
            </div>
            <div className="w-10 h-10 rounded-lg bg-secondary-container/30 flex items-center justify-center text-secondary">
              <span className="material-symbols-outlined text-[22px]">shopping_bag</span>
            </div>
          </div>
          <div className="flex items-center gap-1.5 mt-space-sm pt-space-xs">
            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-surface-container-high text-primary font-label-sm text-label-sm">
              <span className="material-symbols-outlined text-[14px]">north_east</span>
              Active flow
            </span>
            <span className="font-body-sm text-body-sm text-on-surface-variant truncate">orders in pipeline</span>
          </div>
        </div>

        {/* Metric 3: Active Customers */}
        <div className="flex flex-col justify-between bg-surface-container-lowest p-space-md rounded-xl shadow-sm hover:shadow-md transition-shadow relative overflow-hidden group border border-outline-variant/20">
          <div className="absolute -right-6 -bottom-6 w-24 h-24 rounded-full bg-surface-container-high pointer-events-none group-hover:scale-110 transition-transform"></div>
          <div className="flex items-start justify-between">
            <div className="flex flex-col">
              <span className="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">
                Active Customers
              </span>
              <span className="font-headline-lg text-headline-lg text-on-surface mt-1 tracking-tight">
                {loading ? '...' : stats?.totalCustomers ?? 0}
              </span>
            </div>
            <div className="w-10 h-10 rounded-lg bg-surface-container flex items-center justify-center text-on-surface-variant">
              <span className="material-symbols-outlined text-[22px]">groups</span>
            </div>
          </div>
          <div className="flex items-center gap-1.5 mt-space-sm pt-space-xs">
            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-secondary-container text-on-secondary-container font-label-sm text-label-sm">
              <span className="material-symbols-outlined text-[14px]">check</span>
              Verified
            </span>
            <span className="font-body-sm text-body-sm text-on-surface-variant truncate">registered shoppers</span>
          </div>
        </div>

        {/* Metric 4: Low Stock Warnings */}
        <div className="flex flex-col justify-between bg-surface-container-lowest p-space-md rounded-xl shadow-sm hover:shadow-md transition-shadow relative overflow-hidden group border border-outline-variant/20">
          <div className="absolute -right-6 -bottom-6 w-24 h-24 rounded-full bg-error-container/20 pointer-events-none group-hover:scale-110 transition-transform"></div>
          <div className="flex items-start justify-between">
            <div className="flex flex-col">
              <span className="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">
                Low Stock Alerts
              </span>
              <span className="font-headline-lg text-headline-lg text-error mt-1 tracking-tight">
                {loading ? '...' : stats?.lowStockCount ?? 0}
              </span>
            </div>
            <div className="w-10 h-10 rounded-lg bg-error-container/40 flex items-center justify-center text-error">
              <span className="material-symbols-outlined text-[22px]">inventory_2</span>
            </div>
          </div>
          <div className="flex items-center gap-1.5 mt-space-sm pt-space-xs">
            <button
              onClick={() => onNavigate('inventory')}
              className="font-body-sm text-body-sm text-error hover:underline flex items-center gap-1"
            >
              <span>Manage Inventory Refill</span>
              <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
            </button>
          </div>
        </div>
      </section>

      {/* 3. OPERATIONAL TELEMETRY & LIVE FULFILLMENT SPLIT */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-lg items-start">
        {/* LEFT COLUMN: ACTIVE ORDERS QUEUE (8 COLS) */}
        <div className="lg:col-span-8 flex flex-col gap-space-md bg-surface-container-lowest p-space-md rounded-xl shadow-sm border border-outline-variant/20">
          <div className="flex items-center justify-between pb-space-sm border-b border-outline-variant/20">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-primary-container text-on-primary flex items-center justify-center">
                <span className="material-symbols-outlined text-[18px]">local_shipping</span>
              </div>
              <div>
                <h2 className="font-title-md text-title-md text-on-surface">Recent Live Order Stream</h2>
                <p className="font-body-sm text-body-sm text-on-surface-variant">
                  Incoming dispatches requiring packing and hub handoff
                </p>
              </div>
            </div>
            <button
              onClick={() => onNavigate('orders')}
              className="font-label-md text-label-md text-secondary hover:underline flex items-center gap-1"
            >
              <span>All Orders</span>
              <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left font-body-sm text-body-sm">
              <thead>
                <tr className="border-b border-outline-variant/30 text-on-surface-variant font-label-sm uppercase tracking-wider">
                  <th className="pb-3 px-2">Order #</th>
                  <th className="pb-3 px-2">Customer</th>
                  <th className="pb-3 px-2">Items</th>
                  <th className="pb-3 px-2">Amount</th>
                  <th className="pb-3 px-2">Status</th>
                  <th className="pb-3 px-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/10">
                {stats?.recentOrders?.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-on-surface-variant">
                      No active orders currently in the pipeline.
                    </td>
                  </tr>
                )}
                {stats?.recentOrders?.map((ord: any) => {
                  const statusColors: Record<string, string> = {
                    Pending: 'bg-amber-100 text-amber-800',
                    Confirmed: 'bg-blue-100 text-blue-800',
                    Preparing: 'bg-purple-100 text-purple-800',
                    'Out for Delivery': 'bg-orange-100 text-orange-800',
                    Delivered: 'bg-secondary-container text-on-secondary-container',
                    Cancelled: 'bg-error-container text-error',
                  };

                  return (
                    <tr key={ord._id} className="hover:bg-surface-container-low/50 transition-colors">
                      <td className="py-3 px-2 font-semibold text-primary">
                        #{ord.orderNumber}
                      </td>
                      <td className="py-3 px-2">
                        <div className="font-medium text-on-surface">
                          {ord.customer?.name || 'Customer'}
                        </div>
                        <div className="text-[11px] text-on-surface-variant">
                          {ord.customer?.phone || ord.shippingAddress?.phone}
                        </div>
                      </td>
                      <td className="py-3 px-2 text-on-surface-variant">
                        {ord.items?.length || 1} SKUs
                      </td>
                      <td className="py-3 px-2 font-bold text-on-surface">
                        ₹{ord.total}
                      </td>
                      <td className="py-3 px-2">
                        <span
                          className={`px-2 py-0.5 rounded-full font-label-sm text-[11px] font-semibold ${
                            statusColors[ord.orderStatus] || 'bg-surface-container text-on-surface-variant'
                          }`}
                        >
                          {ord.orderStatus}
                        </span>
                      </td>
                      <td className="py-3 px-2 text-right">
                        {['Pending', 'Confirmed', 'Preparing', 'Out for Delivery'].includes(
                          ord.orderStatus
                        ) ? (
                          <button
                            onClick={() => handleAdvanceStatus(ord._id, ord.orderStatus)}
                            className="px-2.5 py-1 rounded-md bg-primary text-on-primary hover:bg-primary-container text-[11px] font-semibold transition-colors cursor-pointer"
                          >
                            Advance
                          </button>
                        ) : (
                          <button
                            onClick={() => onNavigate('orders', { orderId: ord._id })}
                            className="px-2 py-1 rounded-md bg-surface-container text-on-surface-variant text-[11px] font-medium"
                          >
                            Details
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* RIGHT COLUMN: COLD-CHAIN & LOW STOCK REFILL (4 COLS) */}
        <div className="lg:col-span-4 flex flex-col gap-space-md">
          {/* Cold Chain Health Card */}
          <div className="bg-surface-container-lowest p-space-md rounded-xl shadow-sm border border-outline-variant/20 flex flex-col gap-space-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-secondary text-[22px]">device_thermostat</span>
                <span className="font-title-md text-title-md text-on-surface">Cold-Chain Pods</span>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-secondary-container text-on-secondary-container font-label-sm text-[11px] font-semibold">
                3.8°C Safe
              </span>
            </div>
            <p className="font-body-sm text-body-sm text-on-surface-variant">
              Zone A (Dairy &amp; Fresh) and Zone B (Greens) within food safety standards.
            </p>
            <div className="w-full bg-surface-container-low h-2 rounded-full overflow-hidden">
              <div className="bg-secondary h-full rounded-full" style={{ width: '92%' }}></div>
            </div>
          </div>

          {/* Low Stock Quick Refill Card */}
          <div className="bg-surface-container-lowest p-space-md rounded-xl shadow-sm border border-outline-variant/20 flex flex-col gap-space-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-error text-[22px]">warning</span>
                <span className="font-title-md text-title-md text-on-surface">Replenishment Alert</span>
              </div>
              <span className="font-label-sm text-label-sm text-error font-bold">
                {stats?.lowStockProducts?.length || 0} items low
              </span>
            </div>

            <div className="space-y-2 mt-1">
              {stats?.lowStockProducts?.length === 0 ? (
                <div className="text-center py-4 font-body-sm text-on-surface-variant">
                  All inventory buffers are well stocked.
                </div>
              ) : (
                stats?.lowStockProducts?.slice(0, 4).map((prod: any) => (
                  <div
                    key={prod._id}
                    className="flex items-center justify-between p-2 rounded-lg bg-surface-container-low border border-outline-variant/20"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-8 h-8 rounded bg-surface-container-lowest flex items-center justify-center overflow-hidden shrink-0">
                        {prod.images?.[0] ? (
                          <img src={prod.images[0]} alt={prod.name} className="w-full h-full object-cover" />
                        ) : (
                          <span className="material-symbols-outlined text-outline text-[16px]">image</span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="font-label-md text-label-md text-on-surface truncate font-semibold">
                          {prod.name}
                        </div>
                        <div className="font-body-sm text-[11px] text-error">
                          Only {prod.stockQuantity} {prod.unit} left
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={() => handleQuickRefill(prod._id, prod.stockQuantity)}
                      className="px-2 py-1 bg-surface-container-lowest hover:bg-secondary-container text-primary font-label-sm text-[11px] rounded border border-outline-variant/30 font-semibold cursor-pointer shrink-0 transition-colors"
                    >
                      +20 Refill
                    </button>
                  </div>
                ))
              )}
            </div>

            <button
              onClick={() => onNavigate('inventory')}
              className="w-full mt-2 py-2 text-center text-secondary font-label-md text-label-md bg-secondary-container/20 rounded-lg hover:bg-secondary-container/40 transition-colors"
            >
              Open Bulk Stock Adjuster
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
