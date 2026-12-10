import React, { useState, useEffect } from 'react';
import { apiGetAdminProducts, apiGetAdminCategories, apiUpdateStock } from '../lib/api';
import { Pagination } from '../components/common/Pagination';

export const Inventory: React.FC = () => {
  const [products, setProducts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'low' | 'out'>('all');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  // Pagination states
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(15);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItemsCount, setTotalItemsCount] = useState(0);

  // Inward modal
  const [inwardModalOpen, setInwardModalOpen] = useState(false);
  const [inwardProductId, setInwardProductId] = useState('');
  const [inwardQty, setInwardQty] = useState('50');

  const fetchData = async (
    targetPage = page,
    targetLimit = limit,
    targetSearch = search,
    category = selectedCategory,
    filter = statusFilter
  ) => {
    try {
      setLoading(true);
      const [prodRes, catRes] = await Promise.all([
        apiGetAdminProducts({
          category: category || undefined,
          search: targetSearch || undefined,
          lowStock: filter === 'all' ? undefined : filter,
          page: targetPage,
          limit: targetLimit,
        }),
        categories.length > 0 ? Promise.resolve({ success: true, categories }) : apiGetAdminCategories({ limit: 100 }),
      ]);

      if (prodRes.success) {
        setProducts(prodRes.products || []);
        if (prodRes.pagination) {
          setTotalPages(prodRes.pagination.pages);
          setTotalItemsCount(prodRes.pagination.total);
          setPage(prodRes.pagination.page);
        } else {
          setTotalPages(1);
          setTotalItemsCount(prodRes.products?.length || 0);
        }
      }
      if (catRes.success && catRes.categories) setCategories(catRes.categories || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setPage(1);
    fetchData(1, limit, search, selectedCategory, statusFilter);
  }, [selectedCategory, statusFilter]);

  const handlePageChange = (newPage: number) => {
    setPage(newPage);
    fetchData(newPage, limit, search, selectedCategory, statusFilter);
  };

  const handleLimitChange = (newLimit: number) => {
    setLimit(newLimit);
    setPage(1);
    fetchData(1, newLimit, search, selectedCategory, statusFilter);
  };

  const handleSearchSubmit = () => {
    setPage(1);
    fetchData(1, limit, search, selectedCategory, statusFilter);
  };

  const handleAdjust = async (id: string, newStock: number) => {
    if (newStock < 0) newStock = 0;
    try {
      setUpdatingId(id);
      await apiUpdateStock(id, newStock);
      setProducts((prev) =>
        prev.map((p) => (p._id === id ? { ...p, stockQuantity: newStock } : p))
      );
    } catch (err: any) {
      alert(err.message || 'Failed to update stock');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleInwardSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inwardProductId) return;
    const targetProd = products.find((p) => p._id === inwardProductId);
    if (!targetProd) return;

    const added = parseInt(inwardQty, 10) || 0;
    const newStock = targetProd.stockQuantity + added;
    await handleAdjust(inwardProductId, newStock);
    setInwardModalOpen(false);
  };

  const filteredProducts = products;

  const totalCount = totalItemsCount;
  const inStockCount = products.filter((p) => p.stockQuantity > 10).length;
  const lowStockCount = products.filter((p) => p.stockQuantity <= 10 && p.stockQuantity > 0).length;
  const outOfStockCount = products.filter((p) => p.stockQuantity === 0).length;

  return (
    <div className="flex flex-col w-full gap-space-lg">
      {/* BREADCRUMBS & TOP ACTIONS */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-space-md bg-surface-container-lowest p-space-lg rounded-xl shadow-sm border border-outline-variant/20">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-space-xs text-on-surface-variant font-body-sm text-body-sm">
            <span>Console</span>
            <span className="material-symbols-outlined text-[14px]">chevron_right</span>
            <span>Store Operations</span>
            <span className="material-symbols-outlined text-[14px]">chevron_right</span>
            <span className="font-title-md text-title-md text-on-surface">Inventory</span>
          </div>
          <div className="flex items-center gap-space-sm mt-0.5 flex-wrap">
            <h1 className="text-lg sm:text-xl font-bold text-primary tracking-tight">Inventory</h1>
            <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-secondary-container text-on-secondary-container text-[10px] font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-secondary animate-pulse"></span>
              <span>Bhomji Mart Live Stock</span>
            </div>
          </div>
          <p className="text-xs text-on-surface-variant">
            Real-time replenishment monitoring, rapid stock adjustments, and SKU safety thresholds
          </p>
        </div>

        <div className="flex items-center gap-2 self-start md:self-auto flex-wrap">
          <button
            onClick={() => {
              const csvContent =
                'data:text/csv;charset=utf-8,' +
                ['Name,Unit,CurrentStock,SellingPrice']
                  .concat(
                    products.map(
                      (p) => `"${p.name}","${p.unit}",${p.stockQuantity},${p.sellingPrice}`
                    )
                  )
                  .join('\n');
              const encodedUri = encodeURI(csvContent);
              const link = document.createElement('a');
              link.setAttribute('href', encodedUri);
              link.setAttribute('download', 'stock_inventory_ledger.csv');
              document.body.appendChild(link);
              link.click();
              document.body.removeChild(link);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-container-low text-on-surface hover:bg-surface-container transition-colors text-xs font-semibold shadow-2xs cursor-pointer border border-outline-variant/30"
          >
            <span className="material-symbols-outlined text-[16px] text-on-surface-variant">
              file_download
            </span>
            <span>Export Stock Ledger</span>
          </button>
          <button
            onClick={() => {
              if (products.length > 0) setInwardProductId(products[0]._id);
              setInwardModalOpen(true);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary-container text-on-primary hover:bg-primary transition-colors text-xs font-semibold shadow-xs cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">add_box</span>
            <span>+ Quick Inward Refill</span>
          </button>
        </div>
      </div>

      {/* SUMMARY KPI CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {/* Card 1: Total SKUs */}
        <div className="bg-surface-container-lowest rounded-xl p-3 sm:p-3.5 shadow-2xs border border-outline-variant/20 flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div className="flex flex-col">
              <span className="text-[10px] text-on-surface-variant uppercase tracking-wider font-semibold">
                Total Tracked SKUs
              </span>
              {loading ? (
                <div className="h-5 w-14 bg-surface-container rounded-md animate-pulse mt-1" />
              ) : (
                <span className="text-base sm:text-lg text-on-surface mt-0.5 font-bold">
                  {totalCount}
                </span>
              )}
            </div>
            <div className="w-8 h-8 rounded-lg bg-surface-container flex items-center justify-center text-primary">
              <span className="material-symbols-outlined text-[18px]">inventory_2</span>
            </div>
          </div>
          <span className="text-[10px] text-on-surface-variant mt-1.5">
            Across {categories.length} store aisles
          </span>
        </div>

        {/* Card 2: In Stock */}
        <div className="bg-surface-container-lowest rounded-xl p-3 sm:p-3.5 shadow-2xs border border-outline-variant/20 flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div className="flex flex-col">
              <span className="text-[10px] text-on-surface-variant uppercase tracking-wider font-semibold">
                Healthy Stock
              </span>
              {loading ? (
                <div className="h-5 w-14 bg-surface-container rounded-md animate-pulse mt-1" />
              ) : (
                <span className="text-base sm:text-lg text-secondary mt-0.5 font-bold">
                  {inStockCount}
                </span>
              )}
            </div>
            <div className="w-8 h-8 rounded-lg bg-secondary-container text-on-secondary-container flex items-center justify-center">
              <span className="material-symbols-outlined text-[18px]">verified</span>
            </div>
          </div>
          <span className="text-[10px] text-secondary mt-1.5">&gt; 10 units buffer</span>
        </div>

        {/* Card 3: Low Stock */}
        <div
          onClick={() => setStatusFilter(statusFilter === 'low' ? 'all' : 'low')}
          className={`bg-surface-container-lowest rounded-xl p-3 sm:p-3.5 shadow-2xs border flex flex-col justify-between cursor-pointer transition-all ${
            statusFilter === 'low' ? 'border-amber-500 ring-2 ring-amber-500/20' : 'border-outline-variant/20'
          }`}
        >
          <div className="flex items-start justify-between">
            <div className="flex flex-col">
              <span className="text-[10px] text-amber-800 uppercase tracking-wider font-semibold">
                Low Stock Warning
              </span>
              {loading ? (
                <div className="h-5 w-14 bg-surface-container rounded-md animate-pulse mt-1" />
              ) : (
                <span className="text-base sm:text-lg text-amber-800 mt-0.5 font-bold">
                  {lowStockCount}
                </span>
              )}
            </div>
            <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center">
              <span className="material-symbols-outlined text-[18px]">warning</span>
            </div>
          </div>
          <span className="text-[10px] text-amber-800 mt-1.5">&le; 10 units remaining</span>
        </div>

        {/* Card 4: Out of Stock */}
        <div
          onClick={() => setStatusFilter(statusFilter === 'out' ? 'all' : 'out')}
          className={`bg-surface-container-lowest rounded-xl p-3 sm:p-3.5 shadow-2xs border flex flex-col justify-between cursor-pointer transition-all ${
            statusFilter === 'out' ? 'border-error ring-2 ring-error/20' : 'border-outline-variant/20'
          }`}
        >
          <div className="flex items-start justify-between">
            <div className="flex flex-col">
              <span className="text-[10px] text-error uppercase tracking-wider font-semibold">
                Depleted / Stockout
              </span>
              {loading ? (
                <div className="h-5 w-14 bg-surface-container rounded-md animate-pulse mt-1" />
              ) : (
                <span className="text-base sm:text-lg text-error mt-0.5 font-bold">
                  {outOfStockCount}
                </span>
              )}
            </div>
            <div className="w-8 h-8 rounded-lg bg-error-container text-on-error-container flex items-center justify-center">
              <span className="material-symbols-outlined text-[18px]">block</span>
            </div>
          </div>
          <span className="text-[10px] text-error mt-1.5">Zero inventory alert</span>
        </div>
      </div>

      {/* FILTER & SEARCH STRIP */}
      <div className="bg-surface-container-lowest p-space-md rounded-xl shadow-sm border border-outline-variant/20 flex flex-col md:flex-row items-center justify-between gap-space-md">
        <div className="relative w-full md:w-80">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-[18px]">
            search
          </span>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearchSubmit()}
            placeholder="Search SKU name or unit..."
            className="w-full bg-surface-container-low pl-9 pr-4 py-2 rounded-lg text-body-md text-on-surface outline-none focus:ring-2 focus:ring-primary"
          />
        </div>

        <div className="flex items-center gap-space-sm w-full md:w-auto overflow-x-auto">
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="bg-surface-container-low px-3 py-2 rounded-lg text-body-sm text-on-surface outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1 bg-surface-container-low p-1 rounded-lg">
            <button
              onClick={() => setStatusFilter('all')}
              className={`px-3 py-1 rounded font-label-sm text-label-sm ${
                statusFilter === 'all'
                  ? 'bg-surface-container-lowest shadow-xs text-primary font-bold'
                  : 'text-on-surface-variant'
              }`}
            >
              All ({products.length})
            </button>
            <button
              onClick={() => setStatusFilter('low')}
              className={`px-3 py-1 rounded font-label-sm text-label-sm ${
                statusFilter === 'low'
                  ? 'bg-amber-100 text-amber-800 font-bold'
                  : 'text-on-surface-variant'
              }`}
            >
              Low ({lowStockCount})
            </button>
            <button
              onClick={() => setStatusFilter('out')}
              className={`px-3 py-1 rounded font-label-sm text-label-sm ${
                statusFilter === 'out'
                  ? 'bg-error text-on-error font-bold'
                  : 'text-on-surface-variant'
              }`}
            >
              Out ({outOfStockCount})
            </button>
          </div>
        </div>
      </div>

      {/* RAPID STOCK EDITOR TABLE */}
      <div className="bg-surface-container-lowest rounded-xl shadow-sm border border-outline-variant/20 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-surface-container-low border-b border-outline-variant/20 text-on-surface-variant text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider">
                <th className="py-2 px-3">Product / SKU</th>
                <th className="py-2 px-3">Category</th>
                <th className="py-2 px-3">Unit</th>
                <th className="py-2 px-3">Current Stock</th>
                <th className="py-2 px-3 text-center">Quick Adjust</th>
                <th className="py-2 px-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/10">
              {loading ? (
                [...Array(6)].map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="py-2 px-3">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-lg bg-surface-container shrink-0"></div>
                        <div>
                          <div className="h-3.5 bg-surface-container rounded w-32"></div>
                          <div className="h-2.5 bg-surface-container rounded w-20 mt-1"></div>
                        </div>
                      </div>
                    </td>
                    <td className="py-2 px-3">
                      <div className="h-4 bg-surface-container rounded-full w-20"></div>
                    </td>
                    <td className="py-2 px-3">
                      <div className="h-3.5 bg-surface-container rounded w-12"></div>
                    </td>
                    <td className="py-2 px-3">
                      <div className="h-3.5 bg-surface-container rounded w-16"></div>
                    </td>
                    <td className="py-2 px-3 text-center">
                      <div className="h-6 bg-surface-container rounded-lg w-24 mx-auto"></div>
                    </td>
                    <td className="py-2 px-3 text-right">
                      <div className="h-4 bg-surface-container rounded-full w-16 ml-auto"></div>
                    </td>
                  </tr>
                ))
              ) : filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-on-surface-variant text-xs">
                    No matching inventory SKUs found.
                  </td>
                </tr>
              ) : (
                filteredProducts.map((p) => {
                  const isLow = p.stockQuantity <= 10 && p.stockQuantity > 0;
                  const isOut = p.stockQuantity === 0;

                  return (
                    <tr key={p._id} className="hover:bg-surface-container-low/40 transition-colors">
                      <td className="py-2 px-3">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-md bg-surface-container flex items-center justify-center overflow-hidden shrink-0 border border-outline-variant/30">
                            {p.images?.[0] ? (
                              <img src={p.images[0]} alt={p.name} className="w-full h-full object-cover" />
                            ) : (
                              <span className="material-symbols-outlined text-outline text-[16px]">
                                image
                              </span>
                            )}
                          </div>
                          <div>
                            <span className="text-xs text-on-surface font-semibold truncate max-w-xs block">
                              {p.name}
                            </span>
                            <span className="font-mono text-[10px] text-on-surface-variant">
                              SKU: {p.slug}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="py-2 px-3 text-on-surface-variant text-xs">
                        {p.category?.name || 'Uncategorized'}
                      </td>

                      <td className="py-2 px-3 font-medium text-on-surface text-xs">{p.unit}</td>

                      {/* Interactive Stock Number Counter */}
                      <td className="py-2 px-3">
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => handleAdjust(p._id, p.stockQuantity - 1)}
                            disabled={updatingId === p._id || p.stockQuantity <= 0}
                            className="w-7 h-7 rounded-md bg-surface-container-low hover:bg-surface-container flex items-center justify-center text-on-surface cursor-pointer disabled:opacity-30"
                          >
                            <span className="material-symbols-outlined text-[16px]">remove</span>
                          </button>
                          <input
                            type="number"
                            min="0"
                            value={p.stockQuantity}
                            onChange={(e) => {
                              const val = parseInt(e.target.value, 10);
                              if (!isNaN(val)) handleAdjust(p._id, val);
                            }}
                            className="w-16 text-center py-1 bg-surface-container-low rounded-md font-bold text-on-surface outline-none focus:ring-1 focus:ring-primary"
                          />
                          <button
                            onClick={() => handleAdjust(p._id, p.stockQuantity + 1)}
                            disabled={updatingId === p._id}
                            className="w-7 h-7 rounded-md bg-surface-container-low hover:bg-surface-container flex items-center justify-center text-on-surface cursor-pointer disabled:opacity-30"
                          >
                            <span className="material-symbols-outlined text-[16px]">add</span>
                          </button>
                        </div>
                      </td>

                      {/* Quick Adjust Action Chips */}
                      <td className="py-3 px-space-md text-center">
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => handleAdjust(p._id, p.stockQuantity + 10)}
                            className="px-2 py-0.5 rounded bg-surface-container hover:bg-primary-fixed hover:text-on-primary-fixed font-label-sm text-[11px] text-on-surface-variant font-semibold transition-colors cursor-pointer"
                          >
                            +10
                          </button>
                          <button
                            onClick={() => handleAdjust(p._id, p.stockQuantity + 25)}
                            className="px-2 py-0.5 rounded bg-surface-container hover:bg-primary-fixed hover:text-on-primary-fixed font-label-sm text-[11px] text-on-surface-variant font-semibold transition-colors cursor-pointer"
                          >
                            +25
                          </button>
                          <button
                            onClick={() => handleAdjust(p._id, 0)}
                            className="px-2 py-0.5 rounded bg-error-container/40 hover:bg-error-container font-label-sm text-[11px] text-error font-semibold transition-colors cursor-pointer"
                          >
                            Zero Out
                          </button>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-3 px-space-md text-right">
                        {isOut ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-error-container text-error font-label-sm text-[11px] font-bold">
                            Depleted
                          </span>
                        ) : isLow ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-label-sm text-[11px] font-bold">
                            Low Buffer
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-secondary-container text-on-secondary-container font-label-sm text-[11px] font-semibold">
                            Optimal
                          </span>
                        )}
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
          pageSizeOptions={[10, 15, 25, 50]}
        />
      </div>

      {/* Quick Inward Refill Modal */}
      {inwardModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-md bg-surface-container-lowest rounded-2xl shadow-2xl overflow-hidden border border-outline-variant/30 animate-in fade-in zoom-in-95">
            <div className="p-space-lg bg-surface-container-low border-b border-outline-variant/20 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-[22px]">warehouse</span>
                <h3 className="font-title-md text-title-md text-on-surface font-bold">
                  Quick Stock Inward Receipt
                </h3>
              </div>
              <button
                onClick={() => setInwardModalOpen(false)}
                className="p-1 rounded-lg hover:bg-surface-container text-on-surface-variant cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <form onSubmit={handleInwardSubmit} className="p-space-lg flex flex-col gap-space-md">
              <div className="flex flex-col gap-1.5">
                <label className="font-label-md text-label-md text-on-surface">Target Product SKU</label>
                <select
                  value={inwardProductId}
                  onChange={(e) => setInwardProductId(e.target.value)}
                  className="w-full bg-surface-container-low px-4 py-2.5 rounded-lg text-body-md text-on-surface outline-none focus:ring-2 focus:ring-primary"
                >
                  {products.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.name} (Current: {p.stockQuantity} {p.unit})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="font-label-md text-label-md text-on-surface">Units Inwarded (+)</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={inwardQty}
                  onChange={(e) => setInwardQty(e.target.value)}
                  className="w-full bg-surface-container-low px-4 py-2.5 rounded-lg text-body-md font-bold text-primary outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div className="flex items-center justify-end gap-space-sm pt-2">
                <button
                  type="button"
                  onClick={() => setInwardModalOpen(false)}
                  className="px-space-md py-2 rounded-lg text-on-surface hover:bg-surface-container font-label-md text-label-md cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-space-lg py-2 rounded-lg bg-primary text-on-primary hover:bg-primary-container font-label-md text-label-md shadow-md cursor-pointer"
                >
                  Confirm Inward
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
