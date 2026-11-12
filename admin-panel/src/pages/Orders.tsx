import React, { useState, useEffect } from 'react';
import { apiGetAdminOrders, apiUpdateOrderStatus } from '../lib/api';
import { OrderDetailModal } from './OrderDetailModal';
import { Pagination } from '../components/common/Pagination';

interface OrdersProps {
  initialOrderId?: string;
}

export const Orders: React.FC<OrdersProps> = ({ initialOrderId }) => {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeStatus, setActiveStatus] = useState('All');
  const [search, setSearch] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<any | null>(null);

  // Pagination states
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(15);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const fetchOrders = async (targetPage = page, targetLimit = limit, status = activeStatus, targetSearch = search) => {
    try {
      setLoading(true);
      const res = await apiGetAdminOrders({
        status: status === 'All' ? undefined : status,
        search: targetSearch || undefined,
        page: targetPage,
        limit: targetLimit,
      });
      if (res.success && res.orders) {
        setOrders(res.orders);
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
      setLoading(false);
    }
  };

  useEffect(() => {
    setPage(1);
    fetchOrders(1, limit, activeStatus, search);
  }, [activeStatus]);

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

  const handleQuickAdvance = async (e: React.MouseEvent, order: any) => {
    e.stopPropagation();
    const nextMap: Record<string, string> = {
      Pending: 'Confirmed',
      Confirmed: 'Preparing',
      Preparing: 'Out for Delivery',
      'Out for Delivery': 'Delivered',
    };
    const next = nextMap[order.orderStatus];
    if (!next) return;

    try {
      await apiUpdateOrderStatus(order._id, next);
      fetchOrders();
    } catch (err) {
      console.error(err);
    }
  };

  const statusCategories = [
    { label: 'All Orders', id: 'All', color: 'bg-primary' },
    { label: 'Pending', id: 'Pending', color: 'bg-amber-500' },
    { label: 'Confirmed', id: 'Confirmed', color: 'bg-blue-500' },
    { label: 'Preparing', id: 'Preparing', color: 'bg-purple-500' },
    { label: 'Out for Delivery', id: 'Out for Delivery', color: 'bg-orange-500' },
    { label: 'Delivered', id: 'Delivered', color: 'bg-secondary' },
    { label: 'Cancelled', id: 'Cancelled', color: 'bg-error' },
  ];

  const getStatusCount = (statusId: string) => {
    if (statusId === 'All') return orders.length;
    return orders.filter((o) => o.orderStatus === statusId).length;
  };

  const getStatusSum = (statusId: string) => {
    const list = statusId === 'All' ? orders : orders.filter((o) => o.orderStatus === statusId);
    return list.reduce((sum, o) => sum + (o.total || 0), 0);
  };

  return (
    <div className="flex flex-col w-full gap-space-lg">
      {/* Top Context Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-space-md bg-surface-container-lowest p-space-lg rounded-xl shadow-sm border border-outline-variant/20">
        <div className="flex flex-col gap-space-xs">
          <div className="flex items-center gap-2">
            <span className="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">
              Console
            </span>
            <span className="text-outline text-xs">/</span>
            <span className="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">
              Store Operations
            </span>
            <span className="text-outline text-xs">/</span>
            <span className="font-label-sm text-label-sm uppercase tracking-wider text-primary font-bold">
              Orders
            </span>
            <div className="flex items-center gap-1.5 ml-3 bg-secondary-container/40 text-on-secondary-container px-2.5 py-0.5 rounded-full font-label-sm text-xs font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-secondary animate-pulse"></span>
              <span>Bhomji Mart • Live Stream</span>
            </div>
          </div>
          <div className="flex items-baseline gap-2 mt-0.5">
            <h1 className="text-lg sm:text-xl font-bold text-primary tracking-tight">Orders</h1>
            <span className="bg-primary-fixed text-on-primary-fixed text-[10px] px-2 py-0.5 rounded-full font-bold">
              Dispatch Console
            </span>
          </div>
          <p className="text-xs text-on-surface-variant">
            Real-time order routing, batch dispatch, and fulfillment lifecycle tracking.
          </p>
        </div>

        {/* Header Actions */}
        <div className="flex items-center gap-2 self-start md:self-auto flex-wrap">
          <button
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
            className="flex items-center gap-1.5 bg-surface-container-low hover:bg-surface-container text-on-surface text-xs font-semibold px-3 py-1.5 rounded-lg shadow-2xs transition-all cursor-pointer border border-outline-variant/30"
          >
            <span className="material-symbols-outlined text-[16px] text-on-surface-variant">
              file_download
            </span>
            <span>Export CSV</span>
          </button>
          <button
            onClick={() => window.print()}
            className="flex items-center gap-1.5 bg-primary hover:bg-primary-container text-on-primary text-xs font-semibold px-3 py-1.5 rounded-lg shadow-xs transition-all cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">print</span>
            <span>Batch Print Slips</span>
          </button>
        </div>
      </div>

      {/* Status Pipeline Cards / Quick Filters */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-space-sm">
        {statusCategories.map((cat) => {
          const isSelected = activeStatus === cat.id;
          return (
            <div
              key={cat.id}
              onClick={() => setActiveStatus(cat.id)}
              className={`group flex flex-col p-3 sm:p-3.5 bg-surface-container-lowest rounded-xl shadow-2xs hover:shadow-sm transition-all duration-200 relative overflow-hidden cursor-pointer border border-outline-variant/20 ${
                isSelected ? 'ring-2 ring-primary bg-primary-fixed/5' : ''
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs text-on-surface-variant font-semibold truncate">
                  {cat.label}
                </span>
                <span className={`w-2 h-2 rounded-full ${cat.color}`}></span>
              </div>
              {loading ? (
                <div className="flex items-baseline gap-2 mt-2">
                  <div className="h-5 w-8 bg-surface-container rounded-md animate-pulse"></div>
                  <div className="h-3.5 w-12 bg-surface-container rounded-md animate-pulse"></div>
                </div>
              ) : (
                <div className="flex items-baseline gap-1.5 mt-2">
                  <span className="text-base sm:text-lg font-bold text-on-surface">
                    {getStatusCount(cat.id)}
                  </span>
                  <span className="text-xs text-secondary font-semibold">
                    ₹{getStatusSum(cat.id).toLocaleString()}
                  </span>
                </div>
              )}
              <span className="text-[11px] text-on-surface-variant mt-1 truncate">
                {cat.id === 'All' ? 'Active stream' : `${cat.id} queue`}
              </span>
              <div
                className={`absolute bottom-0 left-0 right-0 h-1 ${cat.color} ${
                  isSelected ? 'opacity-100' : 'opacity-40'
                }`}
              ></div>
            </div>
          );
        })}
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-surface-container-lowest p-3 sm:p-4 rounded-xl shadow-2xs border border-outline-variant/20 flex flex-col sm:flex-row items-center justify-between gap-space-md">
        <form onSubmit={handleSearchSubmit} className="relative w-full sm:w-80">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-[18px]">
            search
          </span>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by order # (e.g. 1024)..."
            className="w-full bg-surface-container-low pl-9 pr-4 py-2 rounded-lg text-xs sm:text-sm text-on-surface outline-none focus:ring-2 focus:ring-primary"
          />
        </form>

        <div className="flex items-center gap-space-sm text-xs text-on-surface-variant">
          <span>{loading ? 'Refreshing...' : `Showing ${orders.length} orders`}</span>
          <button
            onClick={() => fetchOrders()}
            className="p-1.5 rounded-lg hover:bg-surface-container text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer"
            title="Refresh order stream"
          >
            <span className="material-symbols-outlined text-[18px]">refresh</span>
          </button>
        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-surface-container-lowest rounded-xl shadow-2xs border border-outline-variant/20 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-surface-container-low border-b border-outline-variant/20 text-on-surface-variant text-[10px] sm:text-[11px] font-bold uppercase tracking-wider">
                <th className="py-2 px-3">Order #</th>
                <th className="py-2 px-3">Customer / Destination</th>
                <th className="py-2 px-3">Items</th>
                <th className="py-2 px-3">Total &amp; Payment</th>
                <th className="py-2 px-3">Fulfillment Status</th>
                <th className="py-2 px-3 text-right">Quick Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/10">
              {loading ? (
                [...Array(6)].map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="py-2 px-3">
                      <div className="h-3.5 bg-surface-container rounded w-20"></div>
                      <div className="h-2.5 bg-surface-container rounded w-14 mt-1"></div>
                    </td>
                    <td className="py-2 px-3">
                      <div className="h-3.5 bg-surface-container rounded w-28"></div>
                      <div className="h-2.5 bg-surface-container rounded w-36 mt-1"></div>
                    </td>
                    <td className="py-2 px-3">
                      <div className="h-3.5 bg-surface-container rounded w-16"></div>
                      <div className="h-2.5 bg-surface-container rounded w-24 mt-1"></div>
                    </td>
                    <td className="py-2 px-3">
                      <div className="h-3.5 bg-surface-container rounded w-14"></div>
                      <div className="h-3 bg-surface-container rounded-full w-16 mt-1"></div>
                    </td>
                    <td className="py-2 px-3">
                      <div className="h-5 bg-surface-container rounded-full w-20"></div>
                    </td>
                    <td className="py-2 px-3 text-right">
                      <div className="h-6 bg-surface-container rounded-lg w-20 ml-auto"></div>
                    </td>
                  </tr>
                ))
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-on-surface-variant text-xs">
                    No orders currently in the "{activeStatus}" filter.
                  </td>
                </tr>
              ) : (
                orders.map((ord) => {
                  const statusColors: Record<string, string> = {
                    Pending: 'bg-amber-100 text-amber-800',
                    Confirmed: 'bg-blue-100 text-blue-800',
                    Preparing: 'bg-purple-100 text-purple-800',
                    'Out for Delivery': 'bg-orange-100 text-orange-800',
                    Delivered: 'bg-secondary-container text-on-secondary-container',
                    Cancelled: 'bg-error-container text-error',
                  };

                  const nextMap: Record<string, string> = {
                    Pending: 'Confirm',
                    Confirmed: 'Start Prep',
                    Preparing: 'Dispatch',
                    'Out for Delivery': 'Mark Delivered',
                  };
                  const nextAction = nextMap[ord.orderStatus];

                  return (
                    <tr
                      key={ord._id}
                      onClick={() => setSelectedOrder(ord)}
                      className="hover:bg-surface-container-low/40 transition-colors cursor-pointer"
                    >
                      {/* Order Number & Placed Time */}
                      <td className="py-2 px-3">
                        <div className="flex flex-col">
                          <span className="font-mono text-xs font-bold text-primary whitespace-nowrap">
                            #{ord.orderNumber}
                          </span>
                          <span className="text-[10px] text-on-surface-variant font-mono">
                            {new Date(ord.createdAt).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                      </td>

                      {/* Customer & Address */}
                      <td className="py-2 px-3">
                        <div className="flex flex-col min-w-0">
                          <span className="text-xs text-on-surface font-semibold truncate">
                            {ord.customer?.name || ord.shippingAddress?.recipientName || 'Customer'}
                          </span>
                          <span className="text-[10px] text-on-surface-variant truncate max-w-xs">
                            {ord.shippingAddress?.streetAddress || 'Store Pickup'} •{' '}
                            {ord.shippingAddress?.pincode}
                          </span>
                        </div>
                      </td>

                      {/* Items */}
                      <td className="py-2 px-3">
                        <span className="font-semibold text-on-surface text-xs">
                          {ord.items?.length || 1} SKUs
                        </span>
                        <div className="text-[10px] text-on-surface-variant truncate max-w-[150px]">
                          {ord.items?.map((i: any) => i.name).join(', ')}
                        </div>
                      </td>

                      {/* Total & Payment */}
                      <td className="py-2 px-3">
                        <div className="flex flex-col">
                          <span className="text-xs font-bold text-on-surface">
                            ₹{ord.total}
                          </span>
                          <div className="flex items-center gap-1 mt-0.5">
                            <span className="text-[10px] text-on-surface-variant">
                              {ord.paymentMethod}
                            </span>
                            <span
                              className={`px-1.5 py-0.2 rounded-full text-[9px] font-semibold ${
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
                      <td className="py-2 px-3">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                            statusColors[ord.orderStatus] || 'bg-surface-container text-on-surface-variant'
                          }`}
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-current"></span>
                          {ord.orderStatus}
                        </span>
                      </td>

                      {/* Action */}
                      <td className="py-2 px-3 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1">
                          {nextAction ? (
                            <button
                              onClick={(e) => handleQuickAdvance(e, ord)}
                              className="px-2 py-0.5 rounded-md bg-primary text-on-primary hover:bg-primary-container text-[11px] font-semibold transition-colors shadow-2xs cursor-pointer"
                            >
                              {nextAction}
                            </button>
                          ) : null}
                          <button
                            onClick={() => setSelectedOrder(ord)}
                            className="p-1 rounded-lg bg-surface-container-low hover:bg-surface-container text-on-surface-variant transition-colors cursor-pointer"
                            title="View Full Details"
                          >
                            <span className="material-symbols-outlined text-[16px]">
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
            fetchOrders();
          }}
        />
      )}
    </div>
  );
};
