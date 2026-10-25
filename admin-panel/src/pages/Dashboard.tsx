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

  const totalRevenue = stats?.totalRevenue ?? stats?.todaySales ?? 0;
  const totalOrders = stats?.totalOrders ?? stats?.todayOrderCount ?? 0;
  const todaySales = stats?.todaySales ?? 0;
  const todayOrderCount = stats?.todayOrderCount ?? 0;
  const totalCustomers = stats?.totalCustomers ?? 0;
  const lowStockCount = stats?.lowStockCount ?? 0;

  return (
    <div className="flex flex-col w-full gap-5">
      {/* 1. HEADER & WELCOME STRIP */}
      <section className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 bg-surface-container-lowest p-3.5 sm:p-4 rounded-xl shadow-2xs border border-outline-variant/20">
        <div className="flex flex-col min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="inline-flex items-center justify-center w-1.5 h-1.5 rounded-full bg-secondary animate-pulse"></span>
            <span className="text-[10px] text-secondary uppercase tracking-widest font-semibold">
              Bhomji Mart • Operations Control
            </span>
          </div>
          <h1 className="text-lg sm:text-xl font-bold text-primary tracking-tight mt-0.5">
            Store Operations Control Center
          </h1>
          <p className="text-xs text-on-surface-variant max-w-2xl">
            Live overview for <span className="text-on-surface font-semibold">Bhomji Mart Main Hub</span>.
            Real-time store performance, dispatch stream, and catalog inventory alerts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1 xl:pt-0">
          {/* Quick Actions */}
          <button
            onClick={() => onNavigate('orders')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface text-xs font-semibold transition-colors shadow-2xs cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">receipt_long</span>
            <span>View Orders</span>
          </button>
          <button
            onClick={() => onNavigate('categories')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-container-low hover:bg-surface-container text-primary text-xs font-semibold transition-colors shadow-2xs cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">create_new_folder</span>
            <span>+ Add Category</span>
          </button>
          <button
            onClick={() => onNavigate('product-edit')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary hover:bg-primary-container text-on-primary text-xs font-bold transition-all shadow-xs cursor-pointer active:scale-95"
          >
            <span className="material-symbols-outlined text-[16px]">add_box</span>
            <span>+ Add Product</span>
          </button>
        </div>
      </section>

      {/* 2. TOP SUMMARY METRIC CARDS (4-COLUMN GRID) */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {/* Metric 1: Total Revenue */}
        <div className="flex flex-col justify-between bg-surface-container-lowest p-3 sm:p-3.5 rounded-xl shadow-2xs hover:shadow-xs transition-shadow relative overflow-hidden group border border-outline-variant/20">
          <div className="flex items-start justify-between">
            <div className="flex flex-col">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-on-surface-variant">
                Total Store Revenue
              </span>
              {loading ? (
                <div className="h-5 w-24 bg-surface-container rounded-md animate-pulse mt-1" />
              ) : (
                <span className="text-base sm:text-lg font-bold text-on-surface mt-0.5 tracking-tight">
                  ₹{totalRevenue.toLocaleString()}
                </span>
              )}
            </div>
            <div className="w-8 h-8 rounded-lg bg-primary-fixed/40 flex items-center justify-center text-primary">
              <span className="material-symbols-outlined text-[18px]">payments</span>
            </div>
          </div>
          <div className="flex items-center gap-1.5 mt-2 pt-2 border-t border-outline-variant/15 text-[11px] text-on-surface-variant">
            {loading ? (
              <div className="h-3 w-24 bg-surface-container rounded animate-pulse" />
            ) : todaySales > 0 ? (
              <>
                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-secondary-container text-on-secondary-container text-[10px] font-bold">
                  <span className="material-symbols-outlined text-[11px]">trending_up</span>
                  +₹{todaySales.toLocaleString()}
                </span>
                <span className="truncate">today&apos;s intake</span>
              </>
            ) : (
              <span className="inline-flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-secondary"></span>
                <span>Active revenue ledger</span>
              </span>
            )}
          </div>
        </div>

        {/* Metric 2: Total Orders */}
        <div className="flex flex-col justify-between bg-surface-container-lowest p-3 sm:p-3.5 rounded-xl shadow-2xs hover:shadow-xs transition-shadow relative overflow-hidden group border border-outline-variant/20">
          <div className="flex items-start justify-between">
            <div className="flex flex-col">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-on-surface-variant">
                Total Orders
              </span>
              {loading ? (
                <div className="h-5 w-16 bg-surface-container rounded-md animate-pulse mt-1" />
              ) : (
                <span className="text-base sm:text-lg font-bold text-on-surface mt-0.5 tracking-tight">
                  {totalOrders}
                </span>
              )}
            </div>
            <div className="w-8 h-8 rounded-lg bg-secondary-container/30 flex items-center justify-center text-secondary">
              <span className="material-symbols-outlined text-[18px]">shopping_bag</span>
            </div>
          </div>
          <div className="flex items-center gap-1.5 mt-2 pt-2 border-t border-outline-variant/15 text-[11px] text-on-surface-variant">
            {loading ? (
              <div className="h-3 w-20 bg-surface-container rounded animate-pulse" />
            ) : todayOrderCount > 0 ? (
              <>
                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-secondary-container text-on-secondary-container text-[10px] font-bold">
                  +{todayOrderCount} new
                </span>
                <span className="truncate">orders today</span>
              </>
            ) : (
              <span className="inline-flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-primary"></span>
                <span>All-time dispatch pipeline</span>
              </span>
            )}
          </div>
        </div>

        {/* Metric 3: Active Customers */}
        <div className="flex flex-col justify-between bg-surface-container-lowest p-3 sm:p-3.5 rounded-xl shadow-2xs hover:shadow-xs transition-shadow relative overflow-hidden group border border-outline-variant/20">
          <div className="flex items-start justify-between">
            <div className="flex flex-col">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-on-surface-variant">
                Registered Customers
              </span>
              {loading ? (
                <div className="h-5 w-16 bg-surface-container rounded-md animate-pulse mt-1" />
              ) : (
                <span className="text-base sm:text-lg font-bold text-on-surface mt-0.5 tracking-tight">
                  {totalCustomers}
                </span>
              )}
            </div>
            <div className="w-8 h-8 rounded-lg bg-surface-container flex items-center justify-center text-on-surface-variant">
              <span className="material-symbols-outlined text-[18px]">groups</span>
            </div>
          </div>
          <div className="flex items-center gap-1.5 mt-2 pt-2 border-t border-outline-variant/15 text-[11px] text-on-surface-variant">
            {loading ? (
              <div className="h-3 w-20 bg-surface-container rounded animate-pulse" />
            ) : (
              <>
                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-secondary-container text-on-secondary-container text-[10px] font-bold">
                  Verified
                </span>
                <span className="truncate">active customer profiles</span>
              </>
            )}
          </div>
        </div>

        {/* Metric 4: Low Stock Warnings */}
        <div className="flex flex-col justify-between bg-surface-container-lowest p-3 sm:p-3.5 rounded-xl shadow-2xs hover:shadow-xs transition-shadow relative overflow-hidden group border border-outline-variant/20">
          <div className="flex items-start justify-between">
            <div className="flex flex-col">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-on-surface-variant">
                Low Stock Alerts
              </span>
              {loading ? (
                <div className="h-5 w-16 bg-surface-container rounded-md animate-pulse mt-1" />
              ) : (
                <span className="text-base sm:text-lg font-bold text-error mt-0.5 tracking-tight">
                  {lowStockCount}
                </span>
              )}
            </div>
            <div className="w-8 h-8 rounded-lg bg-error-container/40 flex items-center justify-center text-error">
              <span className="material-symbols-outlined text-[18px]">inventory_2</span>
            </div>
          </div>
          <div className="flex items-center gap-1.5 mt-2 pt-2 border-t border-outline-variant/15 text-[11px]">
            {loading ? (
              <div className="h-3 w-24 bg-surface-container rounded animate-pulse" />
            ) : (
              <button
                onClick={() => onNavigate('inventory')}
                className="text-error hover:underline flex items-center gap-1 font-semibold cursor-pointer"
              >
                <span>Manage Inventory Refill</span>
                <span className="material-symbols-outlined text-[12px]">arrow_forward</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* 3. OPERATIONAL TELEMETRY & LIVE FULFILLMENT SPLIT */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN: ACTIVE ORDERS QUEUE (8 COLS) */}
        <div className="lg:col-span-8 flex flex-col gap-4 bg-surface-container-lowest p-5 rounded-2xl shadow-xs border border-outline-variant/20">
          <div className="flex items-center justify-between pb-3 border-b border-outline-variant/20">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-primary-container text-on-primary flex items-center justify-center">
                <span className="material-symbols-outlined text-[18px]">local_shipping</span>
              </div>
              <div>
                <h2 className="text-sm sm:text-base font-bold text-on-surface">Recent Live Order Stream</h2>
                <p className="text-xs text-on-surface-variant">
                  Incoming dispatches requiring packing and hub handoff
                </p>
              </div>
            </div>
            <button
              onClick={() => onNavigate('orders')}
              className="text-xs font-bold text-secondary hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>All Orders</span>
              <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-outline-variant/25 text-on-surface-variant text-[11px] font-bold uppercase tracking-wider">
                  <th className="pb-2.5 px-2">Order #</th>
                  <th className="pb-2.5 px-2">Customer</th>
                  <th className="pb-2.5 px-2">Items</th>
                  <th className="pb-2.5 px-2">Amount</th>
                  <th className="pb-2.5 px-2">Status</th>
                  <th className="pb-2.5 px-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/10">
                {/* SKELETON LOADING STATE */}
                {loading && (
                  [...Array(5)].map((_, i) => (
                    <tr key={i} className="animate-pulse">
                      <td className="py-3 px-2">
                        <div className="h-4 bg-surface-container rounded w-20"></div>
                      </td>
                      <td className="py-3 px-2">
                        <div className="h-4 bg-surface-container rounded w-24"></div>
                        <div className="h-2.5 bg-surface-container rounded w-16 mt-1"></div>
                      </td>
                      <td className="py-3 px-2">
                        <div className="h-4 bg-surface-container rounded w-14"></div>
                      </td>
                      <td className="py-3 px-2">
                        <div className="h-4 bg-surface-container rounded w-16"></div>
                      </td>
                      <td className="py-3 px-2">
                        <div className="h-5 bg-surface-container rounded-full w-20"></div>
                      </td>
                      <td className="py-3 px-2 text-right">
                        <div className="h-6 bg-surface-container rounded-lg w-16 ml-auto"></div>
                      </td>
                    </tr>
                  ))
                )}

                {/* EMPTY STATE */}
                {!loading && stats?.recentOrders?.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-on-surface-variant text-xs">
                      No active orders currently in the pipeline.
                    </td>
                  </tr>
                )}

                {/* REAL DATA */}
                {!loading && stats?.recentOrders?.map((ord: any) => {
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
                      <td className="py-3 px-2 font-mono font-bold text-primary text-xs whitespace-nowrap">
                        #{ord.orderNumber}
                      </td>
                      <td className="py-3 px-2">
                        <div className="font-semibold text-on-surface text-xs truncate max-w-[140px]">
                          {ord.customer?.name || 'Customer'}
                        </div>
                        <div className="text-[11px] text-on-surface-variant">
                          {ord.customer?.phone || ord.shippingAddress?.phone}
                        </div>
                      </td>
                      <td className="py-3 px-2 text-on-surface-variant text-xs">
                        {ord.items?.length || 1} SKUs
                      </td>
                      <td className="py-3 px-2 font-bold text-on-surface text-xs">
                        ₹{ord.total}
                      </td>
                      <td className="py-3 px-2">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap ${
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
                            className="px-2.5 py-1 rounded-lg bg-primary text-on-primary hover:bg-primary-container text-[11px] font-bold transition-colors cursor-pointer"
                          >
                            Advance
                          </button>
                        ) : (
                          <button
                            onClick={() => onNavigate('orders', { orderId: ord._id })}
                            className="px-2.5 py-1 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface-variant text-[11px] font-semibold transition-colors cursor-pointer"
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

        {/* RIGHT COLUMN: STORE HEALTH & LOW STOCK REFILL (4 COLS) */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          {/* Store Operations Status Card */}
          <div className="bg-surface-container-lowest p-5 rounded-2xl shadow-xs border border-outline-variant/20 flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-secondary text-[20px]">storefront</span>
                <span className="text-sm font-bold text-on-surface">Store Status</span>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-secondary-container text-on-secondary-container text-[11px] font-bold">
                Online &amp; Active
              </span>
            </div>
            <p className="text-xs text-on-surface-variant leading-relaxed">
              Jaipur / Mahapura Central Hub is operating with active Razorpay and Cash-on-Delivery payment channels.
            </p>
            <div className="flex items-center justify-between pt-2 border-t border-outline-variant/15 text-xs text-on-surface-variant">
              <span>Catalog Buffer</span>
              <span className="font-bold text-on-surface">{stats?.totalProducts ?? 0} SKUs Active</span>
            </div>
          </div>

          {/* Low Stock Quick Refill Card */}
          <div className="bg-surface-container-lowest p-5 rounded-2xl shadow-xs border border-outline-variant/20 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-error text-[20px]">warning</span>
                <span className="text-sm font-bold text-on-surface">Replenishment Alert</span>
              </div>
              <span className="text-xs text-error font-bold">
                {stats?.lowStockProducts?.length || 0} items low
              </span>
            </div>

            <div className="space-y-2 mt-0.5">
              {loading ? (
                [...Array(3)].map((_, i) => (
                  <div key={i} className="flex items-center justify-between p-2 rounded-xl bg-surface-container-low animate-pulse">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-lg bg-surface-container"></div>
                      <div>
                        <div className="h-3.5 bg-surface-container rounded w-24"></div>
                        <div className="h-2.5 bg-surface-container rounded w-16 mt-1"></div>
                      </div>
                    </div>
                    <div className="h-6 bg-surface-container rounded-lg w-16"></div>
                  </div>
                ))
              ) : stats?.lowStockProducts?.length === 0 ? (
                <div className="text-center py-4 text-xs text-on-surface-variant">
                  All inventory buffers are well stocked.
                </div>
              ) : (
                stats?.lowStockProducts?.slice(0, 4).map((prod: any) => (
                  <div
                    key={prod._id}
                    className="flex items-center justify-between p-2 rounded-xl bg-surface-container-low border border-outline-variant/20"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-surface-container-lowest flex items-center justify-center overflow-hidden shrink-0 border border-outline-variant/20">
                        {prod.images?.[0] ? (
                          <img src={prod.images[0]} alt={prod.name} className="w-full h-full object-cover" />
                        ) : (
                          <span className="material-symbols-outlined text-outline text-[16px]">image</span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs text-on-surface truncate font-semibold">
                          {prod.name}
                        </div>
                        <div className="text-[11px] text-error font-medium">
                          Only {prod.stockQuantity} {prod.unit} left
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={() => handleQuickRefill(prod._id, prod.stockQuantity)}
                      className="px-2.5 py-1 bg-surface-container-lowest hover:bg-secondary-container text-primary text-[11px] rounded-lg border border-outline-variant/30 font-bold cursor-pointer shrink-0 transition-colors"
                    >
                      +20
                    </button>
                  </div>
                ))
              )}
            </div>

            <button
              onClick={() => onNavigate('inventory')}
              className="w-full py-2 text-center text-secondary text-xs font-bold bg-secondary-container/20 rounded-xl hover:bg-secondary-container/40 transition-colors cursor-pointer"
            >
              Open Bulk Stock Adjuster
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
