import React, { useState, useEffect } from 'react';
import { apiGetAdminCustomers } from '../lib/api';
import { Pagination } from '../components/common/Pagination';

export const Customers: React.FC = () => {
  const [customers, setCustomers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Pagination states
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(15);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const fetchCustomers = async (targetPage = page, targetLimit = limit, targetSearch = search) => {
    try {
      setLoading(true);
      const res = await apiGetAdminCustomers({
        page: targetPage,
        limit: targetLimit,
        search: targetSearch || undefined,
      });
      if (res.success && res.customers) {
        setCustomers(res.customers);
        if (res.pagination) {
          setTotalPages(res.pagination.pages);
          setTotalCount(res.pagination.total);
          setPage(res.pagination.page);
        } else {
          setTotalPages(1);
          setTotalCount(res.customers.length);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers(page, limit, search);
  }, []);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setSearch(val);
    setPage(1);
    fetchCustomers(1, limit, val);
  };

  const handlePageChange = (newPage: number) => {
    setPage(newPage);
    fetchCustomers(newPage, limit, search);
  };

  const handleLimitChange = (newLimit: number) => {
    setLimit(newLimit);
    setPage(1);
    fetchCustomers(1, newLimit, search);
  };

  const filtered = customers;

  const totalSpentAll = customers.reduce((sum, c) => sum + (c.totalSpent || 0), 0);
  const totalOrdersAll = customers.reduce((sum, c) => sum + (c.totalOrders || 0), 0);

  return (
    <div className="flex flex-col w-full gap-space-lg">
      {/* Page Header Area */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-surface-container-lowest p-3.5 sm:p-4 rounded-xl shadow-2xs border border-outline-variant/20">
        <div className="flex flex-col">
          <div className="flex items-center gap-2 mb-0.5">
            <h1 className="text-lg sm:text-xl font-bold text-primary tracking-tight">Customers</h1>
            <span className="text-[10px] bg-primary-fixed text-on-primary-fixed px-2 py-0.5 rounded-full font-semibold">
              {loading ? '...' : `${customers.length} Registered`}
            </span>
          </div>
          <p className="text-xs text-on-surface-variant max-w-2xl">
            Directory of registered shoppers, spending patterns, delivery footprints, and account verification status.
          </p>
        </div>

        {/* Action Toolset */}
        <div className="flex items-center gap-2 self-start md:self-auto">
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
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-container-low text-on-surface hover:bg-surface-container text-xs font-semibold transition-colors shadow-2xs cursor-pointer border border-outline-variant/30"
          >
            <span className="material-symbols-outlined text-[16px] text-on-surface-variant">
              file_download
            </span>
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* KPI Metric Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-surface-container-lowest rounded-xl p-3 sm:p-3.5 shadow-2xs border border-outline-variant/20 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[10px] text-on-surface-variant uppercase tracking-wider font-semibold">
              Total Shoppers
            </span>
            <div className="w-8 h-8 rounded-lg bg-surface-container-low flex items-center justify-center text-primary">
              <span className="material-symbols-outlined text-[18px]">group</span>
            </div>
          </div>
          {loading ? (
            <div className="h-5 w-14 bg-surface-container rounded-md animate-pulse my-1" />
          ) : (
            <div className="flex items-baseline gap-1.5">
              <span className="text-base sm:text-lg text-on-surface font-bold">
                {customers.length}
              </span>
              <span className="text-[10px] text-secondary bg-primary-fixed px-1.5 py-0.2 rounded-full font-semibold">
                Verified
              </span>
            </div>
          )}
          <span className="text-[10px] text-on-surface-variant mt-1">
            Registered customer accounts
          </span>
        </div>

        <div className="bg-surface-container-lowest rounded-xl p-3 sm:p-3.5 shadow-2xs border border-outline-variant/20 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[10px] text-on-surface-variant uppercase tracking-wider font-semibold">
              Cumulative Orders
            </span>
            <div className="w-8 h-8 rounded-lg bg-surface-container-low flex items-center justify-center text-primary">
              <span className="material-symbols-outlined text-[18px]">shopping_bag</span>
            </div>
          </div>
          {loading ? (
            <div className="h-5 w-14 bg-surface-container rounded-md animate-pulse my-1" />
          ) : (
            <div className="flex items-baseline gap-1.5">
              <span className="text-base sm:text-lg text-on-surface font-bold">
                {totalOrdersAll}
              </span>
              <span className="text-[10px] text-secondary bg-primary-fixed px-1.5 py-0.2 rounded-full font-semibold">
                Total
              </span>
            </div>
          )}
          <span className="text-[10px] text-on-surface-variant mt-1">
            Lifetime orders fulfilled
          </span>
        </div>

        <div className="bg-surface-container-lowest rounded-xl p-3 sm:p-3.5 shadow-2xs border border-outline-variant/20 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[10px] text-on-surface-variant uppercase tracking-wider font-semibold">
              Gross Customer Spend
            </span>
            <div className="w-8 h-8 rounded-lg bg-surface-container-low flex items-center justify-center text-primary">
              <span className="material-symbols-outlined text-[18px]">payments</span>
            </div>
          </div>
          {loading ? (
            <div className="h-5 w-20 bg-surface-container rounded-md animate-pulse my-1" />
          ) : (
            <div className="flex items-baseline gap-1">
              <span className="text-base sm:text-lg text-primary font-bold">
                ₹{totalSpentAll.toLocaleString()}
              </span>
            </div>
          )}
          <span className="text-[10px] text-on-surface-variant mt-1">
            Lifetime GMV contribution
          </span>
        </div>
      </div>

      {/* Search Bar */}
      <div className="bg-surface-container-lowest p-2.5 sm:p-3 rounded-xl shadow-2xs border border-outline-variant/20 flex items-center justify-between">
        <div className="relative w-full sm:w-80">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-[16px]">
            search
          </span>
          <input
            type="text"
            value={search}
            onChange={handleSearchChange}
            placeholder="Search by name, email or phone..."
            className="w-full bg-surface-container-low pl-8 pr-3 py-1.5 rounded-lg text-xs text-on-surface outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
        <span className="text-xs text-on-surface-variant">Showing {totalCount || filtered.length} customers</span>
      </div>

      {/* Customers Table */}
      <div className="bg-surface-container-lowest rounded-xl shadow-2xs border border-outline-variant/20 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-surface-container-low border-b border-outline-variant/20 text-on-surface-variant text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider">
                <th className="py-2 px-3">Customer</th>
                <th className="py-2 px-3">Phone</th>
                <th className="py-2 px-3">Orders Placed</th>
                <th className="py-2 px-3">Total Spend</th>
                <th className="py-2 px-3">Last Order Date</th>
                <th className="py-2 px-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/10">
              {loading ? (
                [...Array(6)].map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="py-2 px-3">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-surface-container shrink-0"></div>
                        <div>
                          <div className="h-3.5 bg-surface-container rounded w-28"></div>
                          <div className="h-2.5 bg-surface-container rounded w-36 mt-1"></div>
                        </div>
                      </div>
                    </td>
                    <td className="py-2 px-3">
                      <div className="h-3.5 bg-surface-container rounded w-20"></div>
                    </td>
                    <td className="py-2 px-3">
                      <div className="h-3.5 bg-surface-container rounded w-12"></div>
                    </td>
                    <td className="py-2 px-3">
                      <div className="h-3.5 bg-surface-container rounded w-16"></div>
                    </td>
                    <td className="py-2 px-3">
                      <div className="h-3.5 bg-surface-container rounded w-16"></div>
                    </td>
                    <td className="py-2 px-3 text-right">
                      <div className="h-4 bg-surface-container rounded-full w-14 ml-auto"></div>
                    </td>
                  </tr>
                ))
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-on-surface-variant text-xs">
                    No customers found matching "{search}".
                  </td>
                </tr>
              ) : (
                filtered.map((c) => (
                  <tr key={c._id} className="hover:bg-surface-container-low/40 transition-colors">
                    <td className="py-2 px-3">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-primary-container text-on-primary flex items-center justify-center font-bold text-xs shrink-0">
                          {c.name ? c.name[0].toUpperCase() : 'U'}
                        </div>
                        <div>
                          <span className="text-xs text-on-surface font-semibold block">{c.name}</span>
                          <span className="text-[10px] text-on-surface-variant">{c.email}</span>
                        </div>
                      </div>
                    </td>
                    <td className="py-2 px-3 font-mono text-[11px] text-on-surface-variant">
                      {c.phone || 'Not provided'}
                    </td>
                    <td className="py-2 px-3 text-on-surface font-medium text-xs">
                      {c.totalOrders || 0} orders
                    </td>
                    <td className="py-2 px-3 font-bold text-primary text-xs">
                      ₹{c.totalSpent?.toLocaleString() || 0}
                    </td>
                    <td className="py-2 px-3 text-on-surface-variant text-[11px]">
                      {c.lastOrderDate ? new Date(c.lastOrderDate).toLocaleDateString() : 'Never'}
                    </td>
                    <td className="py-2 px-3 text-right">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-secondary-container text-on-secondary-container text-[10px] font-semibold">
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
