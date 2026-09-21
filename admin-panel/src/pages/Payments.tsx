import React, { useState, useEffect } from 'react';
import { apiGetAdminPayments } from '../lib/api';

export const Payments: React.FC = () => {
  const [payments, setPayments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [gatewayFilter, setGatewayFilter] = useState<'All' | 'Razorpay' | 'COD'>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Successful' | 'Pending' | 'Failed'>('All');

  const fetchPayments = async () => {
    try {
      setLoading(true);
      const res = await apiGetAdminPayments({
        gateway: gatewayFilter === 'All' ? undefined : gatewayFilter,
        status: statusFilter === 'All' ? undefined : statusFilter,
      });
      if (res.success && res.payments) {
        setPayments(res.payments);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPayments();
  }, [gatewayFilter, statusFilter]);

  const totalCollected = payments
    .filter((p) => p.status === 'Successful')
    .reduce((sum, p) => sum + (p.amount || 0), 0);
  const codTotal = payments
    .filter((p) => p.gateway === 'COD' && p.status === 'Successful')
    .reduce((sum, p) => sum + (p.amount || 0), 0);
  const onlineTotal = payments
    .filter((p) => p.gateway === 'Razorpay' && p.status === 'Successful')
    .reduce((sum, p) => sum + (p.amount || 0), 0);
  const successCount = payments.filter((p) => p.status === 'Successful').length;

  return (
    <div className="flex flex-col w-full gap-space-lg">
      {/* Top Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-space-md bg-surface-container-lowest p-space-lg rounded-xl shadow-sm border border-outline-variant/20">
        <div className="flex flex-col gap-space-xs">
          <div className="flex items-center gap-space-xs">
            <h1 className="font-headline-lg text-headline-lg text-primary tracking-tight">
              Payments &amp; Reconciliation
            </h1>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-secondary-container text-on-secondary-container font-label-sm text-label-sm font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-secondary animate-pulse"></span>
              Live Feed
            </span>
          </div>
          <p className="font-body-md text-body-md text-on-surface-variant max-w-3xl">
            Real-time payment reconciliations, customer transaction ledger, and cash-on-delivery settlements for Indiranagar Hub #04.
          </p>
        </div>

        <div className="flex items-center gap-space-sm self-start lg:self-center shrink-0">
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
            className="inline-flex items-center gap-2 px-space-md py-2.5 rounded-lg bg-surface-container-low text-on-surface hover:bg-surface-container font-label-md text-label-md shadow-xs transition-all cursor-pointer border border-outline-variant/30"
          >
            <span className="material-symbols-outlined text-[18px] text-on-surface-variant">
              download
            </span>
            <span>Export Ledger (CSV)</span>
          </button>
        </div>
      </div>

      {/* Summary Metric Cards (4-column grid) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-space-md">
        {/* Total Revenue */}
        <div className="p-space-md bg-surface-container-lowest rounded-xl shadow-sm border border-outline-variant/20 flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div className="flex flex-col">
              <span className="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider">
                Total Reconciled
              </span>
              <span className="font-headline-lg text-headline-lg text-primary font-bold mt-1">
                ₹{totalCollected.toLocaleString()}
              </span>
            </div>
            <div className="p-2.5 rounded-lg bg-primary-fixed text-primary flex items-center justify-center">
              <span className="material-symbols-outlined text-[22px]">payments</span>
            </div>
          </div>
          <span className="font-body-sm text-body-sm text-secondary mt-2">
            Verified settlements
          </span>
        </div>

        {/* Razorpay Online */}
        <div className="p-space-md bg-surface-container-lowest rounded-xl shadow-sm border border-outline-variant/20 flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div className="flex flex-col">
              <span className="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider">
                Online (Razorpay)
              </span>
              <span className="font-headline-lg text-headline-lg text-on-surface font-bold mt-1">
                ₹{onlineTotal.toLocaleString()}
              </span>
            </div>
            <div className="p-2.5 rounded-lg bg-surface-container flex items-center justify-center text-primary">
              <span className="material-symbols-outlined text-[22px]">account_balance</span>
            </div>
          </div>
          <span className="font-body-sm text-body-sm text-on-surface-variant mt-2">
            Instant bank transfers
          </span>
        </div>

        {/* Cash On Delivery */}
        <div className="p-space-md bg-surface-container-lowest rounded-xl shadow-sm border border-outline-variant/20 flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div className="flex flex-col">
              <span className="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider">
                COD Cash Collected
              </span>
              <span className="font-headline-lg text-headline-lg text-secondary font-bold mt-1">
                ₹{codTotal.toLocaleString()}
              </span>
            </div>
            <div className="p-2.5 rounded-lg bg-secondary-container text-on-secondary-container flex items-center justify-center">
              <span className="material-symbols-outlined text-[22px]">local_shipping</span>
            </div>
          </div>
          <span className="font-body-sm text-body-sm text-secondary mt-2">
            Rider handoff settled
          </span>
        </div>

        {/* Success Rate */}
        <div className="p-space-md bg-surface-container-lowest rounded-xl shadow-sm border border-outline-variant/20 flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div className="flex flex-col">
              <span className="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider">
                Success Transactions
              </span>
              <span className="font-headline-lg text-headline-lg text-on-surface font-bold mt-1">
                {successCount}
              </span>
            </div>
            <div className="p-2.5 rounded-lg bg-surface-container flex items-center justify-center text-on-surface-variant">
              <span className="material-symbols-outlined text-[22px]">check_circle</span>
            </div>
          </div>
          <span className="font-body-sm text-body-sm text-on-surface-variant mt-2">
            {payments.length} total entries
          </span>
        </div>
      </div>

      {/* Filter Tabs Strip */}
      <div className="bg-surface-container-lowest p-space-md rounded-xl shadow-sm border border-outline-variant/20 flex flex-col sm:flex-row items-center justify-between gap-space-md">
        <div className="flex items-center gap-1 bg-surface-container-low p-1 rounded-lg">
          {(['All', 'Razorpay', 'COD'] as const).map((gw) => (
            <button
              key={gw}
              onClick={() => setGatewayFilter(gw)}
              className={`px-3 py-1.5 rounded-md font-label-md text-label-md transition-colors ${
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
          {(['All', 'Successful', 'Pending', 'Failed'] as const).map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1 rounded font-label-sm text-label-sm ${
                statusFilter === st
                  ? 'bg-primary text-on-primary font-bold shadow-xs'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Payments Ledger Table */}
      <div className="bg-surface-container-lowest rounded-xl shadow-sm border border-outline-variant/20 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left font-body-sm text-body-sm">
            <thead>
              <tr className="bg-surface-container-low border-b border-outline-variant/20 text-on-surface-variant font-label-sm uppercase tracking-wider">
                <th className="py-3 px-space-md">Transaction ID</th>
                <th className="py-3 px-space-md">Order #</th>
                <th className="py-3 px-space-md">Customer</th>
                <th className="py-3 px-space-md">Gateway Mode</th>
                <th className="py-3 px-space-md">Amount</th>
                <th className="py-3 px-space-md">Status</th>
                <th className="py-3 px-space-md text-right">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/10">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-on-surface-variant">
                    Loading payment audit log...
                  </td>
                </tr>
              ) : payments.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-on-surface-variant">
                    No transactions match the selected filter.
                  </td>
                </tr>
              ) : (
                payments.map((pmt) => (
                  <tr key={pmt._id} className="hover:bg-surface-container-low/40 transition-colors">
                    <td className="py-3 px-space-md font-mono text-[12px] text-primary">
                      {pmt.razorpayPaymentId || pmt._id.slice(-8).toUpperCase()}
                    </td>

                    <td className="py-3 px-space-md font-semibold text-on-surface">
                      #{pmt.order?.orderNumber || 'N/A'}
                    </td>

                    <td className="py-3 px-space-md">
                      <div className="font-medium text-on-surface">
                        {pmt.customer?.name || 'Customer'}
                      </div>
                      <div className="text-[11px] text-on-surface-variant">{pmt.customer?.phone}</div>
                    </td>

                    <td className="py-3 px-space-md">
                      <span className="inline-flex items-center gap-1 font-label-sm text-[11px] font-semibold text-on-surface">
                        <span className="material-symbols-outlined text-[16px] text-secondary">
                          {pmt.gateway === 'COD' ? 'local_shipping' : 'credit_card'}
                        </span>
                        {pmt.gateway}
                      </span>
                    </td>

                    <td className="py-3 px-space-md font-bold text-on-surface text-[15px]">
                      ₹{pmt.amount}
                    </td>

                    <td className="py-3 px-space-md">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-label-sm text-[11px] font-semibold ${
                          pmt.status === 'Successful'
                            ? 'bg-secondary-container text-on-secondary-container'
                            : pmt.status === 'Pending'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-error-container text-error'
                        }`}
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-current"></span>
                        {pmt.status}
                      </span>
                    </td>

                    <td className="py-3 px-space-md text-right font-body-sm text-[12px] text-on-surface-variant">
                      {new Date(pmt.createdAt).toLocaleString([], {
                        dateStyle: 'short',
                        timeStyle: 'short',
                      })}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
