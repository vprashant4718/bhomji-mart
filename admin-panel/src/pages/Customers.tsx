import React, { useState, useEffect } from 'react';
import { apiGetAdminCustomers } from '../lib/api';

export const Customers: React.FC = () => {
  const [customers, setCustomers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const fetchCustomers = async () => {
    try {
      setLoading(true);
      const res = await apiGetAdminCustomers();
      if (res.success && res.customers) {
        setCustomers(res.customers);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  const filtered = customers.filter((c) => {
    const q = search.toLowerCase();
    return (
      c.name?.toLowerCase().includes(q) ||
      c.email?.toLowerCase().includes(q) ||
      c.phone?.includes(q)
    );
  });

  const totalSpentAll = customers.reduce((sum, c) => sum + (c.totalSpent || 0), 0);
  const totalOrdersAll = customers.reduce((sum, c) => sum + (c.totalOrders || 0), 0);

  return (
    <div className="flex flex-col w-full gap-space-lg">
      {/* Page Header Area */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-space-md bg-surface-container-lowest p-space-lg rounded-xl shadow-sm border border-outline-variant/20">
        <div className="flex flex-col">
          <div className="flex items-center gap-space-xs mb-1">
            <h1 className="font-headline-lg text-headline-lg text-primary tracking-tight">Customers</h1>
            <span className="font-label-sm text-label-sm bg-primary-fixed text-on-primary-fixed px-2 py-0.5 rounded-full font-semibold">
              {customers.length} Registered
            </span>
          </div>
          <p className="font-body-md text-body-md text-on-surface-variant max-w-2xl">
            Directory of registered shoppers, spending patterns, delivery footprints, and account verification status.
          </p>
        </div>

        {/* Action Toolset */}
        <div className="flex items-center gap-space-sm self-start md:self-auto">
          <button
            onClick={() => {
              const csvContent =
                'data:text/csv;charset=utf-8,' +
                ['Name,Email,Phone,TotalOrders,TotalSpent,Joined']
                  .concat(
                    customers.map(
                      (c) =>
                        `"${c.name}","${c.email}","${c.phone || ''}",${c.totalOrders},${c.totalSpent},"${new Date(c.createdAt).toISOString()}"`
                    )
                  )
                  .join('\n');
              const encodedUri = encodeURI(csvContent);
              const link = document.createElement('a');
              link.setAttribute('href', encodedUri);
              link.setAttribute('download', 'registered_customers.csv');
              document.body.appendChild(link);
              link.click();
              document.body.removeChild(link);
            }}
            className="inline-flex items-center gap-1.5 px-space-md py-2 rounded-lg bg-surface-container-low text-on-surface hover:bg-surface-container font-label-md text-label-md transition-colors shadow-xs cursor-pointer border border-outline-variant/30"
          >
            <span className="material-symbols-outlined text-[18px] text-on-surface-variant">
              file_download
            </span>
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* KPI Metric Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-space-md">
        <div className="bg-surface-container-lowest rounded-xl p-space-md shadow-sm border border-outline-variant/20 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-space-sm">
            <span className="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider">
              Total Shoppers
            </span>
            <div className="w-8 h-8 rounded-lg bg-surface-container-low flex items-center justify-center text-primary">
              <span className="material-symbols-outlined text-[18px]">group</span>
            </div>
          </div>
          <div className="flex items-baseline gap-space-xs">
            <span className="font-headline-lg text-headline-lg text-on-surface font-bold">
              {customers.length}
            </span>
            <span className="font-label-sm text-label-sm text-secondary bg-primary-fixed px-1.5 py-0.5 rounded-full flex items-center gap-0.5">
              Verified
            </span>
          </div>
          <span className="font-body-sm text-body-sm text-on-surface-variant mt-1">
            Registered customer accounts
          </span>
        </div>

        <div className="bg-surface-container-lowest rounded-xl p-space-md shadow-sm border border-outline-variant/20 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-space-sm">
            <span className="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider">
              Cumulative Orders
            </span>
            <div className="w-8 h-8 rounded-lg bg-surface-container-low flex items-center justify-center text-primary">
              <span className="material-symbols-outlined text-[18px]">shopping_bag</span>
            </div>
          </div>
          <div className="flex items-baseline gap-space-xs">
            <span className="font-headline-lg text-headline-lg text-on-surface font-bold">
              {totalOrdersAll}
            </span>
            <span className="font-label-sm text-label-sm text-secondary bg-primary-fixed px-1.5 py-0.5 rounded-full flex items-center gap-0.5">
              Total
            </span>
          </div>
          <span className="font-body-sm text-body-sm text-on-surface-variant mt-1">
            Lifetime orders fulfilled
          </span>
        </div>

        <div className="bg-surface-container-lowest rounded-xl p-space-md shadow-sm border border-outline-variant/20 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-space-sm">
            <span className="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider">
              Gross Customer Spend
            </span>
            <div className="w-8 h-8 rounded-lg bg-surface-container-low flex items-center justify-center text-primary">
              <span className="material-symbols-outlined text-[18px]">payments</span>
            </div>
          </div>
          <div className="flex items-baseline gap-space-xs">
            <span className="font-headline-lg text-headline-lg text-primary font-bold">
              ₹{totalSpentAll.toLocaleString()}
            </span>
          </div>
          <span className="font-body-sm text-body-sm text-on-surface-variant mt-1">
            Lifetime GMV contribution
          </span>
        </div>
      </div>

      {/* Search Bar */}
      <div className="bg-surface-container-lowest p-space-md rounded-xl shadow-sm border border-outline-variant/20 flex items-center justify-between">
        <div className="relative w-full sm:w-80">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-[18px]">
            search
          </span>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email or phone..."
            className="w-full bg-surface-container-low pl-9 pr-4 py-2 rounded-lg text-body-md text-on-surface outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
        <span className="font-body-sm text-on-surface-variant">Showing {filtered.length} customers</span>
      </div>

      {/* Customers Table */}
      <div className="bg-surface-container-lowest rounded-xl shadow-sm border border-outline-variant/20 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left font-body-sm text-body-sm">
            <thead>
              <tr className="bg-surface-container-low border-b border-outline-variant/20 text-on-surface-variant font-label-sm uppercase tracking-wider">
                <th className="py-3 px-space-md">Customer</th>
                <th className="py-3 px-space-md">Phone</th>
                <th className="py-3 px-space-md">Orders Placed</th>
                <th className="py-3 px-space-md">Total Spend</th>
                <th className="py-3 px-space-md">Last Order Date</th>
                <th className="py-3 px-space-md text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/10">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-on-surface-variant">
                    Loading customer directory...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-on-surface-variant">
                    No customers found matching "{search}".
                  </td>
                </tr>
              ) : (
                filtered.map((c) => (
                  <tr key={c._id} className="hover:bg-surface-container-low/40 transition-colors">
                    <td className="py-3 px-space-md">
                      <div className="flex items-center gap-space-sm">
                        <div className="w-9 h-9 rounded-full bg-primary-container text-on-primary flex items-center justify-center font-bold text-sm shrink-0">
                          {c.name ? c.name[0].toUpperCase() : 'U'}
                        </div>
                        <div>
                          <span className="font-title-md text-body-md text-on-surface font-semibold block">
                            {c.name}
                          </span>
                          <span className="font-body-sm text-[11px] text-on-surface-variant">
                            {c.email}
                          </span>
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-space-md text-on-surface font-medium">
                      {c.phone || 'Not provided'}
                    </td>

                    <td className="py-3 px-space-md font-semibold text-on-surface">
                      {c.totalOrders || 0} orders
                    </td>

                    <td className="py-3 px-space-md font-bold text-primary">
                      ₹{c.totalSpent?.toLocaleString() || 0}
                    </td>

                    <td className="py-3 px-space-md text-on-surface-variant">
                      {c.lastOrderDate ? new Date(c.lastOrderDate).toLocaleDateString() : 'Never'}
                    </td>

                    <td className="py-3 px-space-md text-right">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-secondary-container text-on-secondary-container font-label-sm text-[11px] font-semibold">
                        <span className="w-1.5 h-1.5 rounded-full bg-secondary"></span>
                        Active
                      </span>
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
