'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';
import { api } from '../../lib/api';
import { connectCustomerSocket } from '../../lib/socket';
import { Order } from '../../lib/types';
import { AccountPageLayout } from '../../components/account/AccountPageLayout';

export default function OrdersHistoryPage() {
  const router = useRouter();
  const { user, isLoading: isAuthLoading } = useAuth();
  const { showToast } = useToast();
  const { addToCart } = useCart();
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'all' | 'active' | 'delivered' | 'cancelled'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Pagination states
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(5);

  useEffect(() => {
    if (!isAuthLoading && !user) {
      router.replace('/login?redirect=/orders');
      return;
    }

    async function loadOrders() {
      if (!user) return;
      setIsLoading(true);
      try {
        const res = await api.getMyOrders({ limit: 50 });
        if (res.success && res.orders) {
          setOrders(res.orders);
        }
      } catch (err) {
        console.error('Failed to load orders:', err);
      } finally {
        setIsLoading(false);
      }
    }

    if (user) {
      loadOrders();
    }
  }, [user, isAuthLoading, router]);

  // Live order status updates in My Orders list
  useEffect(() => {
    if (!user) return;
    const socket = connectCustomerSocket();

    const handleOrderUpdate = (payload: any) => {
      if (!payload?.orderId) return;
      setOrders((prev) =>
        prev.map((o) =>
          o._id === payload.orderId
            ? {
                ...o,
                orderStatus: payload.orderStatus || o.orderStatus,
                paymentStatus: payload.paymentStatus || o.paymentStatus,
              }
            : o
        )
      );
    };

    socket.on('order:status_updated', handleOrderUpdate);
    socket.on('payment:confirmed', handleOrderUpdate);

    return () => {
      socket.off('order:status_updated', handleOrderUpdate);
      socket.off('payment:confirmed', handleOrderUpdate);
    };
  }, [user]);

  const filteredOrders = orders.filter((order) => {
    // Tab filter
    if (activeTab === 'active') {
      if (['Delivered', 'Cancelled'].includes(order.orderStatus)) return false;
    } else if (activeTab === 'delivered') {
      if (order.orderStatus !== 'Delivered') return false;
    } else if (activeTab === 'cancelled') {
      if (order.orderStatus !== 'Cancelled') return false;
    }

    // Search query filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchNumber = order.orderNumber.toLowerCase().includes(q);
      const matchItem = order.items.some((item) => item.name.toLowerCase().includes(q));
      if (!matchNumber && !matchItem) return false;
    }

    return true;
  });

  useEffect(() => {
    setPage(1);
  }, [activeTab, searchQuery]);

  const totalPages = Math.ceil(filteredOrders.length / limit) || 1;
  const paginatedOrders = filteredOrders.slice((page - 1) * limit, page * limit);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Pending':
        return {
          label: 'Pending Confirmation',
          bg: 'bg-surface-container-high text-on-surface-variant',
          icon: 'schedule',
          isActive: true,
        };
      case 'Confirmed':
        return {
          label: 'Confirmed • Hub Accepted',
          bg: 'bg-secondary-container/40 text-on-secondary-container',
          icon: 'verified',
          isActive: true,
        };
      case 'Preparing':
        return {
          label: 'Preparing • Packing at Hub',
          bg: 'bg-secondary-container/50 text-on-secondary-container',
          icon: 'shopping_basket',
          isActive: true,
        };
      case 'Out for Delivery':
        return {
          label: 'Out for Delivery • On the way',
          bg: 'bg-secondary-container text-on-secondary-container',
          icon: 'electric_moped',
          isActive: true,
        };
      case 'Delivered':
        return {
          label: 'Delivered to Doorstep',
          bg: 'bg-primary text-on-primary',
          icon: 'check_circle',
          isActive: false,
        };
      case 'Cancelled':
        return {
          label: 'Cancelled',
          bg: 'bg-error-container text-on-error-container',
          icon: 'cancel',
          isActive: false,
        };
      default:
        return {
          label: status,
          bg: 'bg-surface-container text-on-surface',
          icon: 'inventory_2',
          isActive: false,
        };
    }
  };

  return (
    <AccountPageLayout
      title="My Orders & Delivery History"
      description="View your active orders, track live doorstep deliveries, and reorder farm-fresh favorites."
      activeTab="orders"
      rightAction={
        <Link
          href="/products"
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-on-primary hover:bg-primary-container text-xs sm:text-sm font-semibold shadow-2xs transition-all cursor-pointer"
        >
          <span className="material-symbols-outlined text-[18px]">shopping_basket</span>
          <span>Order Fresh Groceries</span>
        </Link>
      }
    >
      {isLoading ? (
        <div className="py-20 flex flex-col items-center justify-center text-on-surface-variant">
          <span className="material-symbols-outlined text-[36px] text-primary animate-spin mb-2">
            progress_activity
          </span>
          <p className="font-label-md text-label-md">Fetching your grocery orders...</p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Filters & Controls Bar */}
          <div className="bg-surface-container-lowest rounded-2xl p-space-sm shadow-xs border border-surface-container flex flex-col lg:flex-row lg:items-center justify-between gap-space-md">
        {/* Status Segmented Tabs */}
        <div className="flex items-center gap-space-xs overflow-x-auto pb-1 lg:pb-0">
          <button
            onClick={() => setActiveTab('all')}
            className={`px-4 py-2 rounded-xl font-label-md text-label-md flex items-center gap-space-xs transition-all ${
              activeTab === 'all'
                ? 'bg-primary text-on-primary shadow-xs font-bold'
                : 'bg-surface-container text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <span>All</span>
            <span className="bg-primary-container text-on-primary-container text-[11px] px-1.5 py-0.2 rounded-full font-bold">
              {orders.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('active')}
            className={`px-4 py-2 rounded-xl font-label-md text-label-md flex items-center gap-space-xs transition-all ${
              activeTab === 'active'
                ? 'bg-primary text-on-primary shadow-xs font-bold'
                : 'bg-surface-container text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <span>Active</span>
            <span className="bg-secondary-container text-on-secondary-container text-[11px] px-1.5 py-0.2 rounded-full font-bold">
              {orders.filter((o) => !['Delivered', 'Cancelled'].includes(o.orderStatus)).length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('delivered')}
            className={`px-4 py-2 rounded-xl font-label-md text-label-md flex items-center gap-space-xs transition-all ${
              activeTab === 'delivered'
                ? 'bg-primary text-on-primary shadow-xs font-bold'
                : 'bg-surface-container text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <span>Delivered</span>
            <span className="bg-surface-container-high text-on-surface-variant text-[11px] px-1.5 py-0.2 rounded-full font-bold">
              {orders.filter((o) => o.orderStatus === 'Delivered').length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('cancelled')}
            className={`px-4 py-2 rounded-xl font-label-md text-label-md flex items-center gap-space-xs transition-all ${
              activeTab === 'cancelled'
                ? 'bg-primary text-on-primary shadow-xs font-bold'
                : 'bg-surface-container text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <span>Cancelled</span>
            <span className="bg-surface-container-high text-on-surface-variant text-[11px] px-1.5 py-0.2 rounded-full font-bold">
              {orders.filter((o) => o.orderStatus === 'Cancelled').length}
            </span>
          </button>
        </div>

        {/* Search Input */}
        <div className="relative w-full lg:max-w-sm">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline text-[18px]">
            search
          </span>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search items, order ID (#ORD...)"
            className="w-full pl-9 pr-3 py-2 bg-surface-container-low text-on-surface rounded-xl text-body-sm font-body-sm placeholder:text-outline focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary border border-surface-container transition-all"
          />
        </div>
      </div>

      {/* Orders Stack */}
      <div className="flex flex-col gap-space-lg">
        {filteredOrders.length === 0 ? (
          <div className="bg-surface-container-lowest rounded-3xl border border-surface-container p-12 text-center my-4 shadow-xs">
            <div className="w-16 h-16 rounded-full bg-surface-container-low flex items-center justify-center text-outline mx-auto mb-4">
              <span className="material-symbols-outlined text-[32px]">receipt_long</span>
            </div>
            <h2 className="font-headline-sm text-headline-sm text-on-surface font-bold">
              No Orders Found
            </h2>
            <p className="font-body-md text-body-md text-on-surface-variant max-w-sm mx-auto mt-1 mb-6">
              You haven&apos;t placed any orders matching this filter yet.
            </p>
            <Link
              href="/products"
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-primary hover:bg-primary-container text-on-primary font-label-md text-label-md font-bold transition shadow-sm"
            >
              <span>Start Grocery Shopping</span>
              <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
            </Link>
          </div>
        ) : (
          paginatedOrders.map((order) => {
            const badge = getStatusBadge(order.orderStatus);
            const isLive = badge.isActive;
            const dateStr = new Date(order.createdAt).toLocaleDateString('en-IN', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            });

            return (
              <article
                key={order._id}
                className="relative bg-surface-container-lowest rounded-2xl shadow-xs border border-surface-container overflow-hidden transition-all hover:shadow-md"
              >
                {/* Top Accent Gradient Line for active orders */}
                {isLive && (
                  <div className="h-1.5 w-full bg-gradient-to-r from-secondary via-secondary-container to-primary" />
                )}

                <div className="p-space-md sm:p-space-lg flex flex-col gap-space-md">
                  {/* Order Header Meta */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-space-sm pb-space-sm border-b border-surface-container-low">
                    <div className="flex flex-wrap items-center gap-space-sm">
                      <span className="font-headline-sm text-headline-sm text-primary font-bold">
                        Order #{order.orderNumber}
                      </span>
                      <span className="text-outline-variant hidden sm:inline">•</span>
                      <span className="font-body-sm text-body-sm text-on-surface-variant">
                        Placed on {dateStr}
                      </span>
                    </div>

                    {/* Live Status Indicator */}
                    <div
                      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full font-label-md text-label-md font-bold self-start sm:self-auto ${badge.bg}`}
                    >
                      {isLive && (
                        <span className="relative flex h-2.5 w-2.5">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-secondary opacity-75" />
                          <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-secondary" />
                        </span>
                      )}
                      <span className="material-symbols-outlined text-[16px]">{badge.icon}</span>
                      <span>{badge.label}</span>
                    </div>
                  </div>

                  {/* Delivery ETA Strip for Active Orders */}
                  {isLive && (
                    <div className="bg-surface-container-low rounded-xl p-space-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-space-md border border-surface-container">
                      <div className="flex items-center gap-space-md">
                        <div className="w-12 h-12 rounded-xl bg-primary text-on-primary flex items-center justify-center shrink-0 shadow-xs">
                          <span className="material-symbols-outlined text-[26px]">electric_moped</span>
                        </div>
                        <div className="flex flex-col">
                          <span className="font-label-sm text-label-sm text-secondary font-bold uppercase tracking-wider">
                            Doorstep Express Hub
                          </span>
                          <span className="font-headline-sm text-headline-sm text-on-surface font-bold">
                            Arriving in 35–45 mins
                          </span>
                          <span className="font-body-sm text-body-sm text-on-surface-variant flex items-center gap-1 mt-0.5">
                            <span className="material-symbols-outlined text-[15px] text-secondary">
                              location_on
                            </span>
                            Delivering to: {order.shippingAddress?.streetAddress || 'Saved Address'}
                            {order.shippingAddress?.pincode &&
                              !order.shippingAddress?.streetAddress?.includes(order.shippingAddress.pincode) &&
                              `, ${order.shippingAddress.pincode}`}
                          </span>
                        </div>
                      </div>

                      <Link
                        href={`/orders/tracking?id=${order._id}`}
                        className="px-4 py-2 bg-primary text-on-primary rounded-xl font-label-md text-label-md font-bold hover:bg-primary-container transition shadow-xs flex items-center gap-1 self-stretch sm:self-auto justify-center"
                      >
                        <span>Track Live</span>
                        <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                      </Link>
                    </div>
                  )}

                  {/* Product Thumbnails Strip */}
                  <div className="flex flex-col gap-space-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-label-md text-label-md font-bold text-on-surface">
                        {order.items.length} {order.items.length === 1 ? 'item' : 'items'} in this order
                      </span>
                      <span className="font-price-display text-price-display text-primary font-bold">
                        Total: ₹{order.total}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-space-sm pt-space-xs">
                      {order.items.slice(0, 3).map((item, idx) => (
                        <div
                          key={idx}
                          className="flex items-center gap-space-sm p-space-sm rounded-xl bg-surface-container-low border border-surface-container"
                        >
                          <div className="relative w-14 h-14 rounded-lg bg-surface-container-lowest p-1 shrink-0 flex items-center justify-center overflow-hidden">
                            <img
                              src={
                                item.image ||
                                'https://images.unsplash.com/photo-1542838132-92c53300491e?w=200'
                              }
                              alt={item.name}
                              className="w-full h-full object-contain"
                            />
                            <span className="absolute bottom-0.5 right-0.5 bg-surface-container text-on-surface font-label-sm text-[10px] px-1 rounded font-bold">
                              x{item.quantity}
                            </span>
                          </div>
                          <div className="flex flex-col min-w-0">
                            <span className="font-label-md text-label-md text-on-surface font-semibold truncate">
                              {item.name}
                            </span>
                            <span className="font-body-sm text-body-sm text-on-surface-variant">
                              {item.unit}
                            </span>
                            <span className="font-price-display text-label-sm text-primary font-bold">
                              ₹{item.price * item.quantity}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Card Bottom Actions */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-surface-container-low">
                    <div className="flex items-center gap-2 text-on-surface-variant font-label-sm text-label-sm">
                      <span className="font-semibold text-on-surface">
                        Payment: {order.paymentMethod}
                      </span>
                      <span>•</span>
                      <span>Status: {order.paymentStatus}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          for (const item of order.items) {
                            addToCart({
                              _id: item.product,
                              name: item.name,
                              slug: item.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
                              category: { _id: '', name: 'General', slug: 'general' },
                              images: item.image ? [item.image] : [],
                              mrp: item.price,
                              sellingPrice: item.price,
                              unit: item.unit,
                              stockQuantity: 99,
                              isActive: true,
                              isPopular: false,
                              createdAt: new Date().toISOString(),
                            });
                          }
                          showToast(`${order.items.length} items added to your cart!`, 'success');
                        }}
                        className="px-3 py-1.5 rounded-xl border border-surface-container hover:bg-surface-container text-on-surface font-label-md text-xs font-semibold transition cursor-pointer flex items-center gap-1"
                      >
                        <span className="material-symbols-outlined text-[16px]">repeat</span>
                        <span>Reorder</span>
                      </button>

                      <Link
                        href={`/orders/tracking?id=${order._id}`}
                        className={`px-4 py-1.5 rounded-xl font-label-md text-xs sm:text-sm font-bold transition flex items-center gap-1 ${
                          isLive
                            ? 'bg-primary text-on-primary hover:bg-primary-container shadow-2xs'
                            : 'bg-surface-container-low hover:bg-surface-container text-primary'
                        }`}
                      >
                        <span>{isLive ? 'Track Live' : 'View Details'}</span>
                        <span className="material-symbols-outlined text-[16px]">
                          {isLive ? 'electric_moped' : 'arrow_forward'}
                        </span>
                      </Link>
                    </div>
                  </div>
                </div>
              </article>
            );
          })
        )}

        {/* Orders Pagination Controls */}
        {totalPages > 1 && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 px-2 border-t border-surface-container">
            <span className="text-xs text-on-surface-variant">
              Showing <strong className="text-on-surface">{(page - 1) * limit + 1}</strong> to{' '}
              <strong className="text-on-surface">
                {Math.min(page * limit, filteredOrders.length)}
              </strong>{' '}
              of <strong className="text-on-surface">{filteredOrders.length}</strong> orders
            </span>

            <div className="flex items-center gap-1.5 self-center sm:self-auto">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1.5 rounded-xl bg-surface-container-low hover:bg-surface-container text-on-surface text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer flex items-center gap-1 border border-surface-container"
              >
                <span className="material-symbols-outlined text-[16px]">chevron_left</span>
                <span>Previous</span>
              </button>

              {Array.from({ length: totalPages }).map((_, idx) => {
                const pNum = idx + 1;
                const isCurrent = pNum === page;
                if (totalPages > 6 && Math.abs(pNum - page) > 2 && pNum !== 1 && pNum !== totalPages) {
                  if (pNum === 2 || pNum === totalPages - 1) {
                    return (
                      <span key={pNum} className="px-1 text-xs text-outline">
                        ...
                      </span>
                    );
                  }
                  return null;
                }
                return (
                  <button
                    key={pNum}
                    type="button"
                    onClick={() => setPage(pNum)}
                    className={`w-8 h-8 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      isCurrent
                        ? 'bg-primary text-on-primary shadow-xs'
                        : 'bg-surface-container-low hover:bg-surface-container text-on-surface border border-surface-container'
                    }`}
                  >
                    {pNum}
                  </button>
                );
              })}

              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-3 py-1.5 rounded-xl bg-surface-container-low hover:bg-surface-container text-on-surface text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer flex items-center gap-1 border border-surface-container"
              >
                <span>Next</span>
                <span className="material-symbols-outlined text-[16px]">chevron_right</span>
              </button>
            </div>
          </div>
        )}
      </div>
        </div>
      )}
    </AccountPageLayout>
  );
}
