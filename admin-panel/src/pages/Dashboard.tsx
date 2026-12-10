import React, { useEffect, useState } from 'react';
import {
  apiGetAdminStats,
  apiUpdateOrderStatus,
  apiUpdateStock,
  apiGetOrderById,
} from '../lib/api';
import type { AdminTab } from '../components/AdminLayout';
import { OrderDetailModal } from './OrderDetailModal';
import { connectAdminSocket } from '../lib/socket';

interface DashboardProps {
  onNavigate: (tab: AdminTab, params?: any) => void;
}

interface ActionConfig {
  nextStatus: string;
  label: string;
  loadingLabel: string;
  icon: string;
  buttonClass: string;
}

const ACTION_CONFIGS: Record<string, ActionConfig> = {
  Pending: {
    nextStatus: 'Confirmed',
    label: 'Confirm',
    loadingLabel: 'Confirming...',
    icon: 'task_alt',
    buttonClass:
      'bg-blue-600 hover:bg-blue-700 text-white shadow-xs shadow-blue-500/25 focus:ring-blue-400',
  },
  Confirmed: {
    nextStatus: 'Preparing',
    label: 'Start Prep',
    loadingLabel: 'Starting...',
    icon: 'inventory_2',
    buttonClass:
      'bg-purple-600 hover:bg-purple-700 text-white shadow-xs shadow-purple-500/25 focus:ring-purple-400',
  },
  Preparing: {
    nextStatus: 'Out for Delivery',
    label: 'Dispatch',
    loadingLabel: 'Dispatching...',
    icon: 'local_shipping',
    buttonClass:
      'bg-amber-600 hover:bg-amber-700 text-white shadow-xs shadow-amber-500/25 focus:ring-amber-400',
  },
  'Out for Delivery': {
    nextStatus: 'Delivered',
    label: 'Mark Delivered',
    loadingLabel: 'Delivering...',
    icon: 'verified',
    buttonClass:
      'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs shadow-emerald-500/25 focus:ring-emerald-400',
  },
};

export const Dashboard: React.FC<DashboardProps> = ({ onNavigate }) => {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<any | null>(null);
  const [advancingOrderIds, setAdvancingOrderIds] = useState<Record<string, boolean>>({});
  const [refillingProductIds, setRefillingProductIds] = useState<Record<string, boolean>>({});
  const [toastMessage, setToastMessage] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToastMessage({ message, type });
    setTimeout(() => {
      setToastMessage((current) => (current?.message === message ? null : current));
    }, 3500);
  };

  const fetchStats = async (isSilent: boolean = false) => {
    try {
      if (!isSilent) setLoading(true);
      const res = await apiGetAdminStats();
      if (res.success) {
        setStats(res.stats);
      }
    } catch (err) {
      console.error('Failed to load dashboard stats:', err);
    } finally {
      if (!isSilent) setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();

    const socket = connectAdminSocket();
    const handleLiveRefresh = () => {
      fetchStats(true);
    };
    socket.on('order:new', handleLiveRefresh);
    socket.on('order:updated', handleLiveRefresh);
    socket.on('payment:captured', handleLiveRefresh);

    return () => {
      socket.off('order:new', handleLiveRefresh);
      socket.off('order:updated', handleLiveRefresh);
      socket.off('payment:captured', handleLiveRefresh);
    };
  }, []);

  const handleAdvanceStatus = async (
    orderId: string,
    currentStatus: string,
    orderNumber?: string
  ) => {
    const config = ACTION_CONFIGS[currentStatus];
    if (!config) return;
    const nextStatus = config.nextStatus;

    setAdvancingOrderIds((prev) => ({ ...prev, [orderId]: true }));

    // Optimistically advance status in local state so UI is instant and doesn't flicker
    setStats((prevStats: any) => {
      if (!prevStats?.recentOrders) return prevStats;
      return {
        ...prevStats,
        recentOrders: prevStats.recentOrders.map((ord: any) =>
          ord._id === orderId ? { ...ord, orderStatus: nextStatus } : ord
        ),
      };
    });

    try {
      const res = await apiUpdateOrderStatus(orderId, nextStatus);
      if (res.success) {
        showToast(
          `Order #${orderNumber || orderId.slice(-6)} advanced to "${nextStatus}"`,
          'success'
        );
        // Silent background sync without full page loading flicker
        await fetchStats(true);
      } else {
        throw new Error(res.message || 'Failed to update order status');
      }
    } catch (err: any) {
      console.error('Failed to advance order status:', err);
      showToast(err.message || 'Failed to advance order status', 'error');
      // Rollback on error via silent fetch
      await fetchStats(true);
    } finally {
      setAdvancingOrderIds((prev) => {
        const next = { ...prev };
        delete next[orderId];
        return next;
      });
    }
  };

  const handleOpenDetails = async (order: any) => {
    // Instantly open the modal with the available order payload
    setSelectedOrder(order);

    // Silently fetch full hydrated details from backend to ensure latest telemetry & coordinates
    try {
      const res = await apiGetOrderById(order._id);
      if (res?.success && res.order) {
        setSelectedOrder(res.order);
      }
    } catch (err) {
      // In case single fetch fails, existing order payload remains visible
    }
  };

  const handleQuickRefill = async (productId: string, currentStock: number) => {
    setRefillingProductIds((prev) => ({ ...prev, [productId]: true }));
    try {
      await apiUpdateStock(productId, currentStock + 20);
      showToast('Inventory replenished (+20 units)', 'success');
      await fetchStats(true);
    } catch (err: any) {
      console.error(err);
      showToast(err.message || 'Failed to update stock', 'error');
    } finally {
      setRefillingProductIds((prev) => {
        const next = { ...prev };
        delete next[productId];
        return next;
      });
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
                    Pending: 'bg-amber-100 text-amber-800 border-amber-200',
                    Confirmed: 'bg-blue-100 text-blue-800 border-blue-200',
                    Preparing: 'bg-purple-100 text-purple-800 border-purple-200',
                    'Out for Delivery': 'bg-orange-100 text-orange-800 border-orange-200',
                    Delivered: 'bg-emerald-100 text-emerald-800 border-emerald-200',
                    Cancelled: 'bg-rose-100 text-rose-800 border-rose-200',
                  };

                  const isAdvancing = !!advancingOrderIds[ord._id];
                  const actionConfig = ACTION_CONFIGS[ord.orderStatus];

                  return (
                    <tr key={ord._id} className="hover:bg-surface-container-low/50 transition-colors">
                      <td className="py-3 px-2 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleOpenDetails(ord)}
                          className="font-mono font-bold text-primary hover:text-primary-container text-xs flex items-center gap-1 cursor-pointer group text-left"
                          title="View order details on this page"
                        >
                          <span className="group-hover:underline">#{ord.orderNumber}</span>
                          <span className="material-symbols-outlined text-[13px] opacity-0 group-hover:opacity-100 transition-opacity">
                            visibility
                          </span>
                        </button>
                      </td>
                      <td className="py-3 px-2">
                        <div
                          onClick={() => handleOpenDetails(ord)}
                          className="font-semibold text-on-surface text-xs truncate max-w-[140px] cursor-pointer hover:text-primary transition-colors"
                          title="View order details"
                        >
                          {ord.customer?.name || 'Customer'}
                        </div>
                        <div className="text-[11px] text-on-surface-variant flex items-center gap-1">
                          <span className="material-symbols-outlined text-[11px]">call</span>
                          <span>{ord.customer?.phone || ord.shippingAddress?.phone || 'No phone'}</span>
                        </div>
                      </td>
                      <td className="py-3 px-2 text-on-surface-variant text-xs whitespace-nowrap">
                        <span className="font-semibold text-on-surface">{ord.items?.length || 1}</span>{' '}
                        <span>{(ord.items?.length || 1) === 1 ? 'SKU' : 'SKUs'}</span>
                      </td>
                      <td className="py-3 px-2 whitespace-nowrap">
                        <div className="font-bold text-on-surface text-xs">₹{ord.total}</div>
                        <div className="text-[10px] font-semibold text-on-surface-variant uppercase tracking-wider flex items-center gap-1">
                          <span>{ord.paymentMethod || 'COD'}</span>
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              ord.paymentStatus === 'Paid' ? 'bg-emerald-500' : 'bg-amber-500'
                            }`}
                          />
                        </div>
                      </td>
                      <td className="py-3 px-2 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                            statusColors[ord.orderStatus] || 'bg-surface-container text-on-surface-variant border-outline-variant/30'
                          }`}
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-current"></span>
                          <span>{ord.orderStatus}</span>
                        </span>
                      </td>
                      <td className="py-3 px-2 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Semantic Action Button (Confirm / Start Prep / Dispatch / Mark Delivered) */}
                          {actionConfig && (
                            <button
                              type="button"
                              disabled={isAdvancing}
                              onClick={() => handleAdvanceStatus(ord._id, ord.orderStatus, ord.orderNumber)}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-bold text-[11px] transition-all cursor-pointer select-none active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed ${
                                actionConfig.buttonClass
                              }`}
                              title={`Advance to ${actionConfig.nextStatus}`}
                            >
                              {isAdvancing ? (
                                <>
                                  <span className="material-symbols-outlined text-[14px] animate-spin">
                                    progress_activity
                                  </span>
                                  <span>{actionConfig.loadingLabel}</span>
                                </>
                              ) : (
                                <>
                                  <span className="material-symbols-outlined text-[14px]">
                                    {actionConfig.icon}
                                  </span>
                                  <span>{actionConfig.label}</span>
                                </>
                              )}
                            </button>
                          )}

                          {/* Details Button - Opens OrderDetailModal directly on this same page! */}
                          <button
                            type="button"
                            onClick={() => handleOpenDetails(ord)}
                            className="inline-flex items-center justify-center gap-1 px-2.5 py-1 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface text-[11px] font-semibold border border-outline-variant/30 hover:border-outline-variant/60 shadow-2xs transition-all cursor-pointer active:scale-95"
                            title="View order details on this page"
                          >
                            <span className="material-symbols-outlined text-[15px] text-on-surface-variant">
                              visibility
                            </span>
                            <span>Details</span>
                          </button>
                        </div>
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
                      type="button"
                      disabled={refillingProductIds[prod._id]}
                      onClick={() => handleQuickRefill(prod._id, prod.stockQuantity)}
                      className="px-2.5 py-1 bg-surface-container-lowest hover:bg-secondary-container text-primary text-[11px] rounded-lg border border-outline-variant/30 font-bold cursor-pointer shrink-0 transition-colors disabled:opacity-50 flex items-center gap-1"
                    >
                      {refillingProductIds[prod._id] ? (
                        <span className="material-symbols-outlined text-[13px] animate-spin">
                          progress_activity
                        </span>
                      ) : (
                        <span>+20</span>
                      )}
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

      {/* Order Detail Modal - Opens directly on this same Dashboard page! */}
      {selectedOrder && (
        <OrderDetailModal
          order={selectedOrder}
          onClose={() => setSelectedOrder(null)}
          onStatusUpdated={() => {
            setSelectedOrder(null);
            fetchStats(true);
            showToast('Order status updated successfully', 'success');
          }}
        />
      )}

      {/* Floating Action Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-surface-container-lowest text-on-surface shadow-2xl border border-outline-variant/30 animate-in fade-in slide-in-from-bottom-3 duration-200">
          <span
            className={`material-symbols-outlined text-[20px] ${
              toastMessage.type === 'success' ? 'text-secondary' : 'text-error'
            }`}
          >
            {toastMessage.type === 'success' ? 'check_circle' : 'error'}
          </span>
          <span className="text-xs font-bold text-on-surface">{toastMessage.message}</span>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            className="ml-2 text-on-surface-variant hover:text-on-surface cursor-pointer p-0.5"
          >
            <span className="material-symbols-outlined text-[16px]">close</span>
          </button>
        </div>
      )}
    </div>
  );
};
