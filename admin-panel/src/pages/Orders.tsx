import React, { useState, useEffect } from 'react';
import { apiGetAdminOrders, apiUpdateOrderStatus } from '../lib/api';
import { OrderDetailModal } from './OrderDetailModal';
import { Pagination } from '../components/common/Pagination';
import { connectAdminSocket } from '../lib/socket';

interface OrdersProps {
  initialOrderId?: string;
  initialSearch?: string;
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

export const Orders: React.FC<OrdersProps> = ({ initialOrderId, initialSearch }) => {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeStatus, setActiveStatus] = useState('All');
  const [search, setSearch] = useState(initialSearch || '');

  useEffect(() => {
    if (initialSearch !== undefined) {
      setSearch(initialSearch);
    }
  }, [initialSearch]);
  const [selectedOrder, setSelectedOrder] = useState<any | null>(null);

  // Global store status metrics across all orders (persists regardless of active tab filter)
  const [statusMetrics, setStatusMetrics] = useState<Record<string, { count: number; totalAmount: number }>>({
    All: { count: 0, totalAmount: 0 },
    Pending: { count: 0, totalAmount: 0 },
    Confirmed: { count: 0, totalAmount: 0 },
    Preparing: { count: 0, totalAmount: 0 },
    'Out for Delivery': { count: 0, totalAmount: 0 },
    Delivered: { count: 0, totalAmount: 0 },
    Cancelled: { count: 0, totalAmount: 0 },
  });

  // Track order IDs currently advancing to show inline loading on button
  const [advancingOrderIds, setAdvancingOrderIds] = useState<Record<string, boolean>>({});

  // Inline toast notification for seamless action feedback
  const [toastMessage, setToastMessage] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  // Pagination states
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(15);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToastMessage({ message, type });
    setTimeout(() => {
      setToastMessage(null);
    }, 3200);
  };

  const fetchOrders = async (
    targetPage = page,
    targetLimit = limit,
    status = activeStatus,
    targetSearch = search,
    isSilent = false
  ) => {
    try {
      if (!isSilent) {
        setLoading(true);
      }
      const res = await apiGetAdminOrders({
        status: status === 'All' ? undefined : status,
        search: targetSearch || undefined,
        page: targetPage,
        limit: targetLimit,
      });

      if (res.success && res.orders) {
        setOrders(res.orders);

        // Update persistent global status metrics from backend
        if (res.statusCounts) {
          setStatusMetrics(res.statusCounts);
        } else if (status === 'All' && !targetSearch) {
          // Fallback if backend didn't provide statusCounts
          const counts: Record<string, { count: number; totalAmount: number }> = {
            All: { count: res.orders.length, totalAmount: res.orders.reduce((sum: number, o: any) => sum + (o.total || 0), 0) },
            Pending: { count: 0, totalAmount: 0 },
            Confirmed: { count: 0, totalAmount: 0 },
            Preparing: { count: 0, totalAmount: 0 },
            'Out for Delivery': { count: 0, totalAmount: 0 },
            Delivered: { count: 0, totalAmount: 0 },
            Cancelled: { count: 0, totalAmount: 0 },
          };
          for (const o of res.orders) {
            if (counts[o.orderStatus]) {
              counts[o.orderStatus].count += 1;
              counts[o.orderStatus].totalAmount += (o.total || 0);
            }
          }
          setStatusMetrics(counts);
        }

        if (res.pagination) {
          setTotalPages(res.pagination.pages);
          setTotalCount(res.pagination.total);
          setPage(res.pagination.page);
        } else {
          setTotalPages(1);
          setTotalCount(res.orders.length);
        }

        if (initialOrderId) {
          const matched = res.orders.find((o: any) => o._id === initialOrderId);
          if (matched) setSelectedOrder(matched);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      if (!isSilent) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    setPage(1);
    fetchOrders(1, limit, activeStatus, search);
  }, [activeStatus]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(1);
      fetchOrders(1, limit, activeStatus, search);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  // Real-time silent sync on new orders / status / payment updates
  useEffect(() => {
    const socket = connectAdminSocket();
    const handleLiveOrderSync = () => {
      fetchOrders(page, limit, activeStatus, search, true);
    };

    socket.on('order:new', handleLiveOrderSync);
    socket.on('order:updated', handleLiveOrderSync);
    socket.on('payment:captured', handleLiveOrderSync);

    return () => {
      socket.off('order:new', handleLiveOrderSync);
      socket.off('order:updated', handleLiveOrderSync);
      socket.off('payment:captured', handleLiveOrderSync);
    };
  }, [page, limit, activeStatus, search]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchOrders(1, limit, activeStatus, search);
  };

  const handlePageChange = (newPage: number) => {
    setPage(newPage);
    fetchOrders(newPage, limit, activeStatus, search);
  };

  const handleLimitChange = (newLimit: number) => {
    setLimit(newLimit);
    setPage(1);
    fetchOrders(1, newLimit, activeStatus, search);
  };

  // Seamless status advance: NO full-page reload, inline button loading & optimistic state update
  const handleQuickAdvance = async (e: React.MouseEvent, order: any) => {
    e.stopPropagation();
    const config = ACTION_CONFIGS[order.orderStatus];
    if (!config) return;

    const next = config.nextStatus;

    // Set inline loading for THIS order's button
    setAdvancingOrderIds((prev) => ({ ...prev, [order._id]: true }));

    try {
      const res = await apiUpdateOrderStatus(order._id, next);
      if (res && res.success !== false) {
        // Optimistically update order in place without resetting whole page
        setOrders((prev) => {
          if (activeStatus === 'All') {
            return prev.map((o) => (o._id === order._id ? { ...o, orderStatus: next } : o));
          } else {
            // In a filtered tab, remove the transitioned order smoothly
            return prev.filter((o) => o._id !== order._id);
          }
        });

        // Optimistically update global status metrics counts
        setStatusMetrics((prev) => {
          const updated = { ...prev };
          if (updated[order.orderStatus] && updated[order.orderStatus].count > 0) {
            updated[order.orderStatus] = {
              ...updated[order.orderStatus],
              count: updated[order.orderStatus].count - 1,
              totalAmount: Math.max(0, updated[order.orderStatus].totalAmount - (order.total || 0)),
            };
          }
          if (updated[next]) {
            updated[next] = {
              ...updated[next],
              count: updated[next].count + 1,
              totalAmount: updated[next].totalAmount + (order.total || 0),
            };
          }
          return updated;
        });

        showToast(`Order #${order.orderNumber} successfully updated to ${next}!`, 'success');

        // Silent background sync (isSilent: true - does NOT trigger page skeleton loaders!)
        fetchOrders(page, limit, activeStatus, search, true);
      } else {
        showToast(res?.message || 'Failed to update order status', 'error');
      }
    } catch (err: any) {
      console.error(err);
      showToast(err.message || 'Error updating order status', 'error');
    } finally {
      setAdvancingOrderIds((prev) => ({ ...prev, [order._id]: false }));
    }
  };

  const statusCategories = [
    { label: 'All Orders', id: 'All', color: 'bg-primary', lightBg: 'bg-primary/10' },
    { label: 'Pending', id: 'Pending', color: 'bg-amber-500', lightBg: 'bg-amber-500/10' },
    { label: 'Confirmed', id: 'Confirmed', color: 'bg-blue-500', lightBg: 'bg-blue-500/10' },
    { label: 'Preparing', id: 'Preparing', color: 'bg-purple-500', lightBg: 'bg-purple-500/10' },
    { label: 'Out for Delivery', id: 'Out for Delivery', color: 'bg-orange-500', lightBg: 'bg-orange-500/10' },
    { label: 'Delivered', id: 'Delivered', color: 'bg-secondary', lightBg: 'bg-secondary/10' },
    { label: 'Cancelled', id: 'Cancelled', color: 'bg-error', lightBg: 'bg-error/10' },
  ];

  const getStatusCount = (statusId: string) => {
    return statusMetrics[statusId]?.count ?? 0;
  };

  const getStatusSum = (statusId: string) => {
    return statusMetrics[statusId]?.totalAmount ?? 0;
  };

  const statusColors: Record<string, string> = {
    Pending: 'bg-amber-100 text-amber-800 border-amber-200',
    Confirmed: 'bg-blue-100 text-blue-800 border-blue-200',
    Preparing: 'bg-purple-100 text-purple-800 border-purple-200',
    'Out for Delivery': 'bg-orange-100 text-orange-800 border-orange-200',
    Delivered: 'bg-secondary-container text-on-secondary-container border-secondary/30',
    Cancelled: 'bg-error-container text-error border-error/30',
  };

  // Helper to render high-quality workflow buttons with inline spinner
  const renderWorkflowButton = (ord: any, isMobile = false) => {
    const config = ACTION_CONFIGS[ord.orderStatus];
    if (!config) return null;
    const isAdvancing = advancingOrderIds[ord._id] || false;

    return (
      <button
        type="button"
        disabled={isAdvancing}
        onClick={(e) => handleQuickAdvance(e, ord)}
        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all duration-150 cursor-pointer disabled:opacity-75 disabled:cursor-wait active:scale-95 focus:outline-none focus:ring-2 focus:ring-offset-1 select-none ${
          config.buttonClass
        } ${isMobile ? 'w-auto' : ''}`}
        title={`Advance order to ${config.nextStatus}`}
      >
        {isAdvancing ? (
          <>
            <span className="material-symbols-outlined text-[15px] animate-spin">
              progress_activity
            </span>
            <span>{config.loadingLabel}</span>
          </>
        ) : (
          <>
            <span className="material-symbols-outlined text-[15px]">
              {config.icon}
            </span>
            <span>{config.label}</span>
          </>
        )}
      </button>
    );
  };

  return (
    <div className="flex flex-col w-full gap-4 sm:gap-6 relative">
      {/* Top Context Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4 bg-surface-container-lowest p-4 sm:p-5 rounded-2xl shadow-2xs border border-outline-variant/20">
        <div className="flex flex-col gap-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[11px] uppercase tracking-wider text-on-surface-variant font-semibold">
              Console
            </span>
            <span className="text-outline text-xs">/</span>
            <span className="text-[11px] uppercase tracking-wider text-on-surface-variant font-semibold">
              Store Operations
            </span>
            <span className="text-outline text-xs">/</span>
            <span className="text-[11px] uppercase tracking-wider text-primary font-bold">
              Orders
            </span>
            <div className="flex items-center gap-1.5 ml-1 bg-secondary-container/40 text-on-secondary-container px-2 py-0.5 rounded-full text-[11px] font-semibold shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-secondary animate-pulse"></span>
              <span>Live Stream</span>
            </div>
          </div>
          <div className="flex items-baseline gap-2 mt-0.5">
            <h1 className="text-lg sm:text-2xl font-black text-primary tracking-tight">Orders</h1>
            <span className="bg-primary/10 text-primary text-[10px] sm:text-xs px-2.5 py-0.5 rounded-full font-bold">
              Dispatch Console
            </span>
          </div>
          <p className="text-xs text-on-surface-variant line-clamp-1 sm:line-clamp-none">
            Real-time order routing, batch dispatch, and fulfillment lifecycle tracking.
          </p>
        </div>

        {/* Header Actions */}
        <div className="flex items-center gap-2 self-start md:self-auto flex-wrap shrink-0">
          <button
            type="button"
            onClick={() => {
              const csvContent =
                'data:text/csv;charset=utf-8,' +
                ['OrderNumber,Customer,Phone,Status,PaymentMethod,PaymentStatus,Total,Date']
                  .concat(
                    orders.map(
                      (o) =>
                        `"${o.orderNumber}","${o.customer?.name || o.shippingAddress?.recipientName || ''}","${o.customer?.phone || o.shippingAddress?.phone || ''}","${o.orderStatus}","${o.paymentMethod}","${o.paymentStatus}",${o.total},"${new Date(o.createdAt).toISOString()}"`
                    )
                  )
                  .join('\n');
              const encodedUri = encodeURI(csvContent);
              const link = document.createElement('a');
              link.setAttribute('href', encodedUri);
              link.setAttribute('download', 'store_orders.csv');
              document.body.appendChild(link);
              link.click();
              document.body.removeChild(link);
            }}
            className="flex items-center gap-1.5 bg-surface-container-low hover:bg-surface-container text-on-surface text-xs font-semibold px-3 py-2 rounded-xl shadow-2xs transition cursor-pointer border border-outline-variant/30"
          >
            <span className="material-symbols-outlined text-[16px] text-on-surface-variant">
              file_download
            </span>
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="flex items-center gap-1.5 bg-primary hover:bg-primary-container text-on-primary text-xs font-semibold px-3.5 py-2 rounded-xl shadow-xs transition cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">print</span>
            <span>Batch Print Slips</span>
          </button>
        </div>
      </div>

      {/* Status Pipeline Cards / Quick Filters (Mobile: Smooth Horizontal Carousel, Desktop: Responsive Grid) */}
      <div className="flex items-stretch gap-2.5 overflow-x-auto no-scrollbar pb-1 -mx-2 px-2 sm:mx-0 sm:px-0 sm:grid sm:grid-cols-2 md:grid-cols-4 xl:grid-cols-7">
        {statusCategories.map((cat) => {
          const isSelected = activeStatus === cat.id;
          const count = getStatusCount(cat.id);
          const sum = getStatusSum(cat.id);

          return (
            <button
              type="button"
              key={cat.id}
              onClick={() => setActiveStatus(cat.id)}
              className={`group flex flex-col p-3 sm:p-3.5 min-w-[145px] sm:min-w-0 bg-surface-container-lowest rounded-2xl shadow-2xs hover:shadow-sm transition-all duration-200 relative overflow-hidden cursor-pointer border text-left ${
                isSelected
                  ? 'border-primary ring-2 ring-primary/30 bg-primary/5'
                  : 'border-outline-variant/20 hover:border-outline-variant/50'
              }`}
            >
              <div className="flex items-center justify-between w-full gap-1">
                <span className={`text-xs font-bold truncate ${isSelected ? 'text-primary' : 'text-on-surface'}`}>
                  {cat.label}
                </span>
                <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${cat.color}`}></span>
              </div>

              <div className="flex items-baseline gap-1.5 mt-2.5">
                <span className="text-base sm:text-xl font-extrabold text-on-surface">
                  {count}
                </span>
                <span className="text-[11px] sm:text-xs text-secondary font-bold truncate">
                  ₹{sum.toLocaleString()}
                </span>
              </div>

              <span className="text-[10px] text-on-surface-variant mt-1 truncate">
                {cat.id === 'All' ? 'Active stream' : `${cat.id} queue`}
              </span>

              {/* Bottom active status accent bar */}
              <div
                className={`absolute bottom-0 left-0 right-0 h-1 transition-all ${cat.color} ${
                  isSelected ? 'opacity-100' : 'opacity-20 group-hover:opacity-60'
                }`}
              ></div>
            </button>
          );
        })}
      </div>

      {/* Search & Toolbar Bar */}
      <div className="bg-surface-container-lowest p-3 sm:p-4 rounded-2xl shadow-2xs border border-outline-variant/20 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <form onSubmit={handleSearchSubmit} className="relative flex-1 sm:max-w-md">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-[18px]">
            search
          </span>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by order # (e.g. 1024)..."
            className="w-full bg-surface-container-low pl-9 pr-9 py-2 rounded-xl text-xs sm:text-sm text-on-surface outline-none focus:ring-2 focus:ring-primary border border-outline-variant/10"
          />
          {search && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                fetchOrders(1, limit, activeStatus, '');
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface cursor-pointer p-0.5"
            >
              <span className="material-symbols-outlined text-[16px]">close</span>
            </button>
          )}
        </form>

        <div className="flex items-center justify-between sm:justify-end gap-3 text-xs text-on-surface-variant">
          <span className="font-medium">
            {loading ? 'Refreshing...' : `Showing ${orders.length} of ${totalCount} orders`}
          </span>
          <button
            type="button"
            onClick={() => fetchOrders()}
            className="p-2 rounded-xl hover:bg-surface-container text-on-surface-variant hover:text-on-surface transition cursor-pointer flex items-center justify-center border border-outline-variant/20"
            title="Refresh order stream"
          >
            <span className={`material-symbols-outlined text-[18px] ${loading ? 'animate-spin' : ''}`}>
              refresh
            </span>
          </button>
        </div>
      </div>

      {/* Orders Container: Responsive dual-mode (Desktop Table + Mobile Cards) */}
      <div className="bg-surface-container-lowest rounded-2xl shadow-2xs border border-outline-variant/20 overflow-hidden">
        {/* DESKTOP TABLE VIEW (Visible on tablet & desktop screens: md and up) */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-surface-container-low border-b border-outline-variant/20 text-on-surface-variant text-[11px] font-bold uppercase tracking-wider">
                <th className="py-3 px-4">Order #</th>
                <th className="py-3 px-4">Customer / Destination</th>
                <th className="py-3 px-4">Items</th>
                <th className="py-3 px-4">Total &amp; Payment</th>
                <th className="py-3 px-4">Fulfillment Status</th>
                <th className="py-3 px-4 text-right">Quick Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/10">
              {loading ? (
                [...Array(5)].map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="py-3 px-4">
                      <div className="h-4 bg-surface-container rounded w-20"></div>
                      <div className="h-3 bg-surface-container rounded w-14 mt-1"></div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="h-4 bg-surface-container rounded w-28"></div>
                      <div className="h-3 bg-surface-container rounded w-36 mt-1"></div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="h-4 bg-surface-container rounded w-16"></div>
                      <div className="h-3 bg-surface-container rounded w-24 mt-1"></div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="h-4 bg-surface-container rounded w-14"></div>
                      <div className="h-3 bg-surface-container rounded-full w-16 mt-1"></div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="h-6 bg-surface-container rounded-full w-24"></div>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="h-7 bg-surface-container rounded-lg w-24 ml-auto"></div>
                    </td>
                  </tr>
                ))
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-on-surface-variant text-xs">
                    <div className="flex flex-col items-center justify-center space-y-2">
                      <span className="material-symbols-outlined text-[32px] text-outline">inbox</span>
                      <p className="font-semibold text-on-surface">No orders found in "{activeStatus}" filter.</p>
                      {activeStatus !== 'All' && (
                        <button
                          type="button"
                          onClick={() => setActiveStatus('All')}
                          className="text-xs font-bold text-primary underline cursor-pointer"
                        >
                          View All Orders
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                orders.map((ord) => {
                  return (
                    <tr
                      key={ord._id}
                      onClick={() => setSelectedOrder(ord)}
                      className="hover:bg-surface-container-low/50 transition-colors cursor-pointer group"
                    >
                      {/* Order Number & Placed Time */}
                      <td className="py-3 px-4">
                        <div className="flex flex-col">
                          <span className="font-mono text-xs font-extrabold text-primary whitespace-nowrap">
                            #{ord.orderNumber}
                          </span>
                          <span className="text-[10px] text-on-surface-variant font-medium mt-0.5">
                            {new Date(ord.createdAt).toLocaleDateString([], {
                              month: 'short',
                              day: 'numeric',
                            })}{' '}
                            •{' '}
                            {new Date(ord.createdAt).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                      </td>

                      {/* Customer & Address */}
                      <td className="py-3 px-4">
                        <div className="flex flex-col min-w-0 max-w-xs">
                          <span className="text-xs text-on-surface font-bold truncate">
                            {ord.customer?.name || ord.shippingAddress?.recipientName || 'Customer'}
                          </span>
                          <span className="text-[11px] text-on-surface-variant truncate mt-0.5">
                            {ord.shippingAddress?.streetAddress || 'Store Pickup'}{' '}
                            {ord.shippingAddress?.pincode ? `• ${ord.shippingAddress.pincode}` : ''}
                          </span>
                        </div>
                      </td>

                      {/* Items */}
                      <td className="py-3 px-4">
                        <span className="font-bold text-on-surface text-xs">
                          {ord.items?.length || 1} SKUs
                        </span>
                        <div className="text-[11px] text-on-surface-variant truncate max-w-[180px] mt-0.5">
                          {ord.items?.map((i: any) => i.name).join(', ') || 'Grocery basket'}
                        </div>
                      </td>

                      {/* Total & Payment */}
                      <td className="py-3 px-4">
                        <div className="flex flex-col">
                          <span className="text-xs font-black text-on-surface">
                            ₹{ord.total}
                          </span>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="text-[10px] text-on-surface-variant font-medium">
                              {ord.paymentMethod}
                            </span>
                            <span
                              className={`px-1.5 py-0.2 rounded-md text-[9px] font-bold ${
                                ord.paymentStatus === 'Paid'
                                  ? 'bg-secondary-container text-on-secondary-container'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {ord.paymentStatus}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                            statusColors[ord.orderStatus] || 'bg-surface-container text-on-surface-variant border-transparent'
                          }`}
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-current"></span>
                          {ord.orderStatus}
                        </span>
                      </td>

                      {/* Quick Action */}
                      <td className="py-3 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-2">
                          {renderWorkflowButton(ord, false)}
                          <button
                            type="button"
                            onClick={() => setSelectedOrder(ord)}
                            className="p-1.5 rounded-xl bg-surface-container-low hover:bg-surface-container text-on-surface-variant hover:text-on-surface transition cursor-pointer border border-outline-variant/20 hover:border-outline-variant/40"
                            title="View Full Details"
                          >
                            <span className="material-symbols-outlined text-[18px]">
                              visibility
                            </span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* MOBILE CARDS VIEW (Clean, touch-friendly card stack on small screens: md:hidden) */}
        <div className="block md:hidden divide-y divide-outline-variant/10">
          {loading ? (
            [...Array(4)].map((_, i) => (
              <div key={i} className="p-4 space-y-2.5 animate-pulse">
                <div className="flex justify-between items-center">
                  <div className="h-4 bg-surface-container rounded w-24"></div>
                  <div className="h-5 bg-surface-container rounded-full w-20"></div>
                </div>
                <div className="h-3 bg-surface-container rounded w-40"></div>
                <div className="h-3 bg-surface-container rounded w-48"></div>
                <div className="flex justify-between items-center pt-2">
                  <div className="h-5 bg-surface-container rounded w-16"></div>
                  <div className="h-8 bg-surface-container rounded-xl w-24"></div>
                </div>
              </div>
            ))
          ) : orders.length === 0 ? (
            <div className="py-12 px-4 text-center text-on-surface-variant text-xs space-y-2">
              <span className="material-symbols-outlined text-[32px] text-outline">inbox</span>
              <p className="font-semibold text-on-surface">No orders found in "{activeStatus}".</p>
              {activeStatus !== 'All' && (
                <button
                  type="button"
                  onClick={() => setActiveStatus('All')}
                  className="text-xs font-bold text-primary underline cursor-pointer"
                >
                  View All Orders
                </button>
              )}
            </div>
          ) : (
            orders.map((ord) => {
              return (
                <div
                  key={ord._id}
                  onClick={() => setSelectedOrder(ord)}
                  className="p-3.5 space-y-2.5 hover:bg-surface-container-low/40 active:bg-surface-container-low transition cursor-pointer"
                >
                  {/* Card Header: Order #, Date, Status */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="font-mono text-xs font-black text-primary truncate">
                        #{ord.orderNumber}
                      </span>
                      <span className="text-[10px] text-on-surface-variant font-medium shrink-0">
                        {new Date(ord.createdAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${
                        statusColors[ord.orderStatus] || 'bg-surface-container text-on-surface-variant border-transparent'
                      }`}
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-current"></span>
                      {ord.orderStatus}
                    </span>
                  </div>

                  {/* Customer & Address */}
                  <div className="space-y-0.5 text-xs">
                    <p className="font-bold text-on-surface truncate">
                      {ord.customer?.name || ord.shippingAddress?.recipientName || 'Customer'}
                    </p>
                    <div className="flex items-center gap-1 text-[11px] text-on-surface-variant truncate">
                      <span className="material-symbols-outlined text-[13px] text-outline shrink-0">
                        location_on
                      </span>
                      <span className="truncate">
                        {ord.shippingAddress?.streetAddress || 'Store Pickup'}
                        {ord.shippingAddress?.pincode ? ` (${ord.shippingAddress.pincode})` : ''}
                      </span>
                    </div>
                  </div>

                  {/* Items summary */}
                  <div className="bg-surface-container-low/60 p-2 rounded-xl text-[11px] text-on-surface-variant flex items-center justify-between gap-2">
                    <span className="font-bold text-on-surface shrink-0">
                      {ord.items?.length || 1} SKUs:
                    </span>
                    <span className="truncate text-[10px]">
                      {ord.items?.map((i: any) => i.name).join(', ') || 'Basket items'}
                    </span>
                  </div>

                  {/* Card Footer: Amount, Payment, Quick Actions */}
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-black text-on-surface">
                        ₹{ord.total}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded-md text-[9px] font-bold ${
                          ord.paymentStatus === 'Paid'
                            ? 'bg-secondary-container text-on-secondary-container'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {ord.paymentMethod} • {ord.paymentStatus}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                      {renderWorkflowButton(ord, true)}
                      <button
                        type="button"
                        onClick={() => setSelectedOrder(ord)}
                        className="p-1.5 rounded-xl bg-surface-container-low text-on-surface-variant hover:text-on-surface transition cursor-pointer border border-outline-variant/20"
                        title="View Full Details"
                      >
                        <span className="material-symbols-outlined text-[18px]">
                          visibility
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Global Pagination Bar */}
        <Pagination
          currentPage={page}
          totalPages={totalPages}
          totalItems={totalCount}
          itemsPerPage={limit}
          onPageChange={handlePageChange}
          onItemsPerPageChange={handleLimitChange}
          pageSizeOptions={[10, 15, 25, 50, 100]}
        />
      </div>

      {/* Order Detail Modal */}
      {selectedOrder && (
        <OrderDetailModal
          order={selectedOrder}
          onClose={() => setSelectedOrder(null)}
          onStatusUpdated={() => {
            setSelectedOrder(null);
            fetchOrders(page, limit, activeStatus, search, true);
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
