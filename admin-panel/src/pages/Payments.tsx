import React, { useState, useEffect } from 'react';
import { apiGetAdminPayments, apiReconcileAdminPayment } from '../lib/api';
import { Pagination } from '../components/common/Pagination';

const isCapturedPayment = (status?: string) =>
  status === 'captured' || status === 'Successful';

const isFailedPayment = (status?: string) =>
  status === 'failed' || status === 'Failed';

const getStatusLabel = (status?: string) => {
  switch (status) {
    case 'captured':
    case 'Successful':
      return 'Captured';
    case 'authorized':
      return 'Authorized';
    case 'created':
      return 'Created';
    case 'pending':
    case 'Pending':
      return 'Pending';
    case 'failed':
    case 'Failed':
      return 'Failed';
    case 'refunded':
      return 'Refunded';
    default:
      return status || 'Pending';
  }
};

export const Payments: React.FC = () => {
  const [payments, setPayments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [reconcilingIds, setReconcilingIds] = useState<Record<string, boolean>>({});
  const [gatewayFilter, setGatewayFilter] = useState<'All' | 'Razorpay' | 'COD'>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | 'captured' | 'Pending' | 'failed' | 'refunded'>('All');

  // Pagination states
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(15);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const fetchPayments = async (
    targetPage = page,
    targetLimit = limit,
    gateway = gatewayFilter,
    status = statusFilter
  ) => {
    try {
      setLoading(true);
      const res = await apiGetAdminPayments({
        gateway: gateway === 'All' ? undefined : gateway,
        status: status === 'All' ? undefined : status,
        page: targetPage,
        limit: targetLimit,
      });
      if (res.success && res.payments) {
        setPayments(res.payments);
        if (res.pagination) {
          setTotalPages(res.pagination.pages);
          setTotalCount(res.pagination.total);
          setPage(res.pagination.page);
        } else {
          setTotalPages(1);
          setTotalCount(res.payments.length);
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
    fetchPayments(1, limit, gatewayFilter, statusFilter);
  }, [gatewayFilter, statusFilter]);

  const handlePageChange = (newPage: number) => {
    setPage(newPage);
    fetchPayments(newPage, limit, gatewayFilter, statusFilter);
  };

  const handleLimitChange = (newLimit: number) => {
    setLimit(newLimit);
    setPage(1);
    fetchPayments(1, newLimit, gatewayFilter, statusFilter);
  };

  const handleReconcile = async (paymentId: string) => {
    setReconcilingIds((prev) => ({ ...prev, [paymentId]: true }));
    try {
      await apiReconcileAdminPayment(paymentId);
      await fetchPayments(page, limit, gatewayFilter, statusFilter);
    } catch (err) {
      console.error('Failed to reconcile payment:', err);
    } finally {
      setReconcilingIds((prev) => {
        const next = { ...prev };
        delete next[paymentId];
        return next;
      });
    }
  };

  const totalCollected = payments
    .filter((p) => isCapturedPayment(p.status))
    .reduce((sum, p) => sum + (p.amount || 0), 0);
  const codTotal = payments
    .filter((p) => p.gateway === 'COD' && isCapturedPayment(p.status))
    .reduce((sum, p) => sum + (p.amount || 0), 0);
  const onlineTotal = payments
    .filter((p) => p.gateway === 'Razorpay' && isCapturedPayment(p.status))
    .reduce((sum, p) => sum + (p.amount || 0), 0);
  const successCount = payments.filter((p) => isCapturedPayment(p.status)).length;

  return (
    <div className="flex flex-col w-full gap-space-lg">
      {/* Top Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 bg-surface-container-lowest p-3.5 sm:p-4 rounded-xl shadow-2xs border border-outline-variant/20">
        <div className="flex flex-col gap-0.5">
          <div className="flex items-center gap-2">
            <h1 className="text-lg sm:text-xl font-bold text-primary tracking-tight">
              Payments &amp; Reconciliation
            </h1>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-secondary-container text-on-secondary-container text-[10px] font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-secondary animate-pulse"></span>
              Live Feed
            </span>
          </div>
          <p className="text-xs text-on-surface-variant max-w-2xl">
            Real-time payment reconciliations, customer transaction ledger, and cash-on-delivery settlements for Bhomji Mart.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start lg:self-center shrink-0">
          <button
            onClick={() => {
              const csvContent =
                'data:text/csv;charset=utf-8,' +
                ['PaymentID,OrderNumber,Customer,Amount,Gateway,Status,Date']
                  .concat(
                    payments.map(
                      (p) =>
                        `"${p._id}","${p.order?.orderNumber || ''}","${p.customer?.name || ''}",${p.amount},"${p.gateway}","${p.status}","${new Date(p.createdAt).toISOString()}"`
                    )
                  )
                  .join('\n');
              const encodedUri = encodeURI(csvContent);
              const link = document.createElement('a');
              link.setAttribute('href', encodedUri);
              link.setAttribute('download', 'payments_reconciliation.csv');
              document.body.appendChild(link);
              link.click();
              document.body.removeChild(link);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-container-low text-on-surface hover:bg-surface-container text-xs font-semibold shadow-2xs transition-all cursor-pointer border border-outline-variant/30"
          >
            <span className="material-symbols-outlined text-[16px] text-on-surface-variant">
              download
            </span>
            <span>Export Ledger (CSV)</span>
          </button>
        </div>
      </div>

      {/* Summary Metric Cards (4-column grid) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        {/* Total Revenue */}
        <div className="p-3 sm:p-3.5 bg-surface-container-lowest rounded-xl shadow-2xs border border-outline-variant/20 flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div className="flex flex-col">
              <span className="text-[10px] text-on-surface-variant uppercase tracking-wider font-semibold">
                Total Reconciled
              </span>
              {loading ? (
                <div className="h-5 w-20 bg-surface-container rounded-md animate-pulse my-1" />
              ) : (
                <span className="text-base sm:text-lg text-primary font-bold mt-0.5">
                  ₹{totalCollected.toLocaleString()}
                </span>
              )}
            </div>
            <div className="w-8 h-8 rounded-lg bg-primary-fixed text-primary flex items-center justify-center">
              <span className="material-symbols-outlined text-[18px]">payments</span>
            </div>
          </div>
          <span className="text-[10px] text-secondary mt-1.5">
            Verified settlements
          </span>
        </div>

        {/* Razorpay Online */}
        <div className="p-3 sm:p-3.5 bg-surface-container-lowest rounded-xl shadow-2xs border border-outline-variant/20 flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div className="flex flex-col">
              <span className="text-[10px] text-on-surface-variant uppercase tracking-wider font-semibold">
                Online (Razorpay)
              </span>
              {loading ? (
                <div className="h-5 w-20 bg-surface-container rounded-md animate-pulse my-1" />
              ) : (
                <span className="text-base sm:text-lg text-on-surface font-bold mt-0.5">
                  ₹{onlineTotal.toLocaleString()}
                </span>
              )}
            </div>
            <div className="w-8 h-8 rounded-lg bg-surface-container flex items-center justify-center text-primary">
              <span className="material-symbols-outlined text-[18px]">account_balance</span>
            </div>
          </div>
          <span className="text-[10px] text-on-surface-variant mt-1.5">
            Instant bank transfers
          </span>
        </div>

        {/* Cash On Delivery */}
        <div className="p-3 sm:p-3.5 bg-surface-container-lowest rounded-xl shadow-2xs border border-outline-variant/20 flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div className="flex flex-col">
              <span className="text-[10px] text-on-surface-variant uppercase tracking-wider font-semibold">
                COD Cash Collected
              </span>
              {loading ? (
                <div className="h-5 w-20 bg-surface-container rounded-md animate-pulse my-1" />
              ) : (
                <span className="text-base sm:text-lg text-secondary font-bold mt-0.5">
                  ₹{codTotal.toLocaleString()}
                </span>
              )}
            </div>
            <div className="w-8 h-8 rounded-lg bg-secondary-container text-on-secondary-container flex items-center justify-center">
              <span className="material-symbols-outlined text-[18px]">local_shipping</span>
            </div>
          </div>
          <span className="text-[10px] text-secondary mt-1.5">
            Rider handoff settled
          </span>
        </div>

        {/* Success Rate */}
        <div className="p-3 sm:p-3.5 bg-surface-container-lowest rounded-xl shadow-2xs border border-outline-variant/20 flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div className="flex flex-col">
              <span className="text-[10px] text-on-surface-variant uppercase tracking-wider font-semibold">
                Success Transactions
              </span>
              {loading ? (
                <div className="h-5 w-14 bg-surface-container rounded-md animate-pulse my-1" />
              ) : (
                <span className="text-base sm:text-lg text-on-surface font-bold mt-0.5">
                  {successCount}
                </span>
              )}
            </div>
            <div className="w-8 h-8 rounded-lg bg-surface-container flex items-center justify-center text-on-surface-variant">
              <span className="material-symbols-outlined text-[18px]">check_circle</span>
            </div>
          </div>
          <span className="text-[10px] text-on-surface-variant mt-1.5">
            {payments.length} total entries
          </span>
        </div>
      </div>

      {/* Filter Tabs Strip */}
      <div className="bg-surface-container-lowest p-2.5 sm:p-3 rounded-xl shadow-2xs border border-outline-variant/20 flex flex-col sm:flex-row items-center justify-between gap-2.5">
        <div className="flex items-center gap-1 bg-surface-container-low p-1 rounded-lg">
          {(['All', 'Razorpay', 'COD'] as const).map((gw) => (
            <button
              key={gw}
              onClick={() => setGatewayFilter(gw)}
              className={`px-2.5 py-1 rounded-md text-xs transition-colors cursor-pointer ${
                gatewayFilter === gw
                  ? 'bg-surface-container-lowest shadow-xs text-primary font-bold'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {gw === 'Razorpay' ? 'Online (Razorpay)' : gw === 'COD' ? 'Cash on Delivery' : 'All Gateways'}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 bg-surface-container-low p-1 rounded-lg">
          {([
            { id: 'All', label: 'All' },
            { id: 'captured', label: 'Captured' },
            { id: 'Pending', label: 'Pending' },
            { id: 'failed', label: 'Failed' },
            { id: 'refunded', label: 'Refunded' },
          ] as const).map((st) => (
            <button
              key={st.id}
              onClick={() => setStatusFilter(st.id)}
              className={`px-2.5 py-1 rounded text-xs transition-colors cursor-pointer ${
                statusFilter === st.id
                  ? 'bg-primary text-on-primary font-bold shadow-xs'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>
      </div>

      {/* Payments Ledger Table */}
      <div className="bg-surface-container-lowest rounded-xl shadow-2xs border border-outline-variant/20 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-surface-container-low border-b border-outline-variant/20 text-on-surface-variant text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider">
                <th className="py-2 px-3">Razorpay IDs</th>
                <th className="py-2 px-3">Order #</th>
                <th className="py-2 px-3">Customer</th>
                <th className="py-2 px-3">Gateway / Method</th>
                <th className="py-2 px-3">Amount</th>
                <th className="py-2 px-3">Status</th>
                <th className="py-2 px-3 text-right">Timestamp / Sync</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/10">
              {loading ? (
                [...Array(6)].map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="py-2 px-3">
                      <div className="h-3.5 bg-surface-container rounded w-24"></div>
                    </td>
                    <td className="py-2 px-3">
                      <div className="h-3.5 bg-surface-container rounded w-20"></div>
                    </td>
                    <td className="py-2 px-3">
                      <div className="h-3.5 bg-surface-container rounded w-28"></div>
                      <div className="h-2.5 bg-surface-container rounded w-20 mt-1"></div>
                    </td>
                    <td className="py-2 px-3">
                      <div className="h-3.5 bg-surface-container rounded w-16"></div>
                    </td>
                    <td className="py-2 px-3">
                      <div className="h-3.5 bg-surface-container rounded w-16"></div>
                    </td>
                    <td className="py-2 px-3">
                      <div className="h-4 bg-surface-container rounded-full w-16"></div>
                    </td>
                    <td className="py-2 px-3 text-right">
                      <div className="h-3.5 bg-surface-container rounded w-20 ml-auto"></div>
                    </td>
                  </tr>
                ))
              ) : payments.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-on-surface-variant text-xs">
                    No transactions match the selected filter.
                  </td>
                </tr>
              ) : (
                payments.map((pmt) => (
                  <tr key={pmt._id} className="hover:bg-surface-container-low/40 transition-colors">
                    <td className="py-2 px-3 font-mono text-[11px] text-primary">
                      <div>{pmt.razorpayPaymentId || pmt._id.slice(-8).toUpperCase()}</div>
                      {pmt.razorpayOrderId && (
                        <div className="text-[10px] text-on-surface-variant">{pmt.razorpayOrderId}</div>
                      )}
                    </td>

                    <td className="py-2 px-3 font-semibold text-on-surface text-xs">
                      #{pmt.order?.orderNumber || 'N/A'}
                    </td>

                    <td className="py-2 px-3">
                      <div className="font-medium text-on-surface text-xs">
                        {pmt.customer?.name || 'Customer'}
                      </div>
                      <div className="text-[10px] text-on-surface-variant">{pmt.customer?.phone}</div>
                    </td>

                    <td className="py-2 px-3">
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-on-surface uppercase">
                        <span className="material-symbols-outlined text-[14px] text-secondary">
                          {pmt.gateway === 'COD' ? 'local_shipping' : 'credit_card'}
                        </span>
                        {pmt.gateway}
                        {pmt.method ? ` (${pmt.method})` : ''}
                      </span>
                    </td>

                    <td className="py-2 px-3 font-bold text-on-surface text-xs">
                      <div>
                        {pmt.currency || 'INR'} ₹{pmt.amount}
                      </div>
                      {pmt.refundStatus && pmt.refundStatus !== 'none' && (
                        <div className="text-[10px] text-purple-700 font-semibold">
                          Refund: {pmt.refundStatus}
                        </div>
                      )}
                    </td>

                    <td className="py-2 px-3">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          isCapturedPayment(pmt.status)
                            ? 'bg-secondary-container text-on-secondary-container'
                            : isFailedPayment(pmt.status)
                            ? 'bg-error-container text-error'
                            : pmt.status === 'refunded'
                            ? 'bg-purple-100 text-purple-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-current"></span>
                        {getStatusLabel(pmt.status)}
                      </span>
                    </td>

                    <td className="py-2 px-3 text-right text-[10px] text-on-surface-variant">
                      <div>
                        {new Date(pmt.paidAt || pmt.createdAt).toLocaleString([], {
                          dateStyle: 'short',
                          timeStyle: 'short',
                        })}
                      </div>
                      {pmt.gateway === 'Razorpay' &&
                        pmt.razorpayOrderId &&
                        !isCapturedPayment(pmt.status) && (
                          <button
                            type="button"
                            disabled={!!reconcilingIds[pmt._id]}
                            onClick={() => handleReconcile(pmt._id)}
                            className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-surface-container hover:bg-surface-container-high text-primary font-bold cursor-pointer disabled:opacity-50"
                          >
                            <span className="material-symbols-outlined text-[12px]">sync</span>
                            <span>{reconcilingIds[pmt._id] ? 'Syncing...' : 'Reconcile'}</span>
                          </button>
                        )}
                    </td>
                  </tr>
                ))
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
          pageSizeOptions={[10, 15, 25, 50]}
        />
      </div>
    </div>
  );
};
