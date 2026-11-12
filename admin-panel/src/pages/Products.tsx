import React, { useState, useEffect } from 'react';
import {
  apiGetAdminProducts,
  apiGetAdminCategories,
  apiDeleteProduct,
  apiUpdateStock,
} from '../lib/api';
import type { AdminTab } from '../components/AdminLayout';
import { Pagination } from '../components/common/Pagination';

interface ProductsProps {
  onNavigate: (tab: AdminTab, params?: any) => void;
}

export const Products: React.FC<ProductsProps> = ({ onNavigate }) => {
  const [products, setProducts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [stockFilter, setStockFilter] = useState<'all' | 'low' | 'out'>('all');
  const [productToDelete, setProductToDelete] = useState<any | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Pagination State
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(15);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const fetchData = async (targetPage = page, targetLimit = limit) => {
    try {
      setLoading(true);
      const [prodRes, catRes] = await Promise.all([
        apiGetAdminProducts({
          search: search || undefined,
          category: selectedCategory || undefined,
          lowStock: stockFilter === 'all' ? undefined : stockFilter,
          page: targetPage,
          limit: targetLimit,
        }),
        categories.length > 0 ? Promise.resolve({ success: true, categories }) : apiGetAdminCategories({ limit: 100 }),
      ]);

      if (prodRes.success) {
        setProducts(prodRes.products || []);
        if (prodRes.pagination) {
          setTotalPages(prodRes.pagination.pages);
          setTotalCount(prodRes.pagination.total);
          setPage(prodRes.pagination.page);
        } else {
          setTotalPages(1);
          setTotalCount(prodRes.products?.length || 0);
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
    fetchData(1, limit);
  }, [selectedCategory, stockFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchData(1, limit);
  };

  const handlePageChange = (newPage: number) => {
    setPage(newPage);
    fetchData(newPage, limit);
  };

  const handleLimitChange = (newLimit: number) => {
    setLimit(newLimit);
    setPage(1);
    fetchData(1, newLimit);
  };

  const confirmDeleteProduct = async () => {
    if (!productToDelete) return;
    try {
      setIsDeleting(true);
      await apiDeleteProduct(productToDelete._id);
      setProductToDelete(null);
      fetchData(page, limit);
    } catch (err: any) {
      alert(err.message || 'Error deleting product');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleStockRefill = async (id: string, currentStock: number) => {
    try {
      const newQty = currentStock + 10;
      await apiUpdateStock(id, newQty);
      setProducts((prev) =>
        prev.map((p) => (p._id === id ? { ...p, stockQuantity: newQty } : p))
      );
    } catch (err) {
      console.error(err);
    }
  };

  const filteredProducts = products;

  const totalSKUs = totalCount;
  const activeSKUs = products.filter((p) => p.isActive).length;
  const lowStockSKUs = products.filter((p) => p.stockQuantity <= 10 && p.stockQuantity > 0).length;
  const outOfStockSKUs = products.filter((p) => p.stockQuantity === 0).length;

  return (
    <div className="flex flex-col w-full gap-space-lg">
      {/* Section 1: Page Header with Metrics & Actions */}
      <header className="flex flex-col xl:flex-row xl:items-end justify-between gap-space-md pb-space-xs">
        <div className="flex flex-col gap-0.5 max-w-2xl">
          <div className="flex items-center gap-space-xs">
            <h1 className="text-lg sm:text-xl font-bold text-primary tracking-tight">Products</h1>
            <span className="bg-primary-fixed text-on-primary-fixed px-2 py-0.5 rounded-full text-[10px] font-semibold">
              SKU Console
            </span>
          </div>
          <p className="text-xs text-on-surface-variant">
            Manage store catalog, SKU availability, inventory levels, and pricing for{' '}
            <span className="font-semibold text-primary">Bhomji Mart</span>
          </p>
        </div>

        {/* Actions Group */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => {
              const csvContent =
                'data:text/csv;charset=utf-8,' +
                ['Name,Category,SellingPrice,MRP,Stock,Unit,Status']
                  .concat(
                    products.map(
                      (p) =>
                        `"${p.name}","${p.category?.name || ''}",${p.sellingPrice},${p.mrp},${p.stockQuantity},"${p.unit}",${p.isActive ? 'Active' : 'Inactive'}`
                    )
                  )
                  .join('\n');
              const encodedUri = encodeURI(csvContent);
              const link = document.createElement('a');
              link.setAttribute('href', encodedUri);
              link.setAttribute('download', 'products_catalog.csv');
              document.body.appendChild(link);
              link.click();
              document.body.removeChild(link);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-container-lowest text-on-surface hover:bg-surface-container transition-colors shadow-2xs text-xs font-semibold cursor-pointer border border-outline-variant/30"
          >
            <span className="material-symbols-outlined text-[16px] text-on-surface-variant">
              file_download
            </span>
            <span>Export CSV</span>
          </button>
          <button
            onClick={() => onNavigate('inventory')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-container-lowest text-on-surface hover:bg-surface-container transition-colors shadow-2xs text-xs font-semibold cursor-pointer border border-outline-variant/30"
          >
            <span className="material-symbols-outlined text-[16px] text-on-surface-variant">layers</span>
            <span>Bulk Stock</span>
          </button>
          <button
            onClick={() => onNavigate('product-edit')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-on-primary hover:bg-primary-container transition-all shadow-xs text-xs font-semibold cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">add</span>
            <span>Add Product</span>
          </button>
        </div>
      </header>

      {/* Section 2: Header Metric Chips / Quick Stats Bar */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-2.5 sm:gap-3">
        <div className="flex items-center gap-2.5 p-3 rounded-xl bg-surface-container-lowest shadow-2xs border border-outline-variant/20">
          <div className="w-8 h-8 rounded-lg bg-surface-container flex items-center justify-center text-primary shrink-0">
            <span className="material-symbols-outlined text-[18px]">inventory_2</span>
          </div>
          <div className="min-w-0">
            <span className="text-[10px] text-on-surface-variant uppercase tracking-wider font-semibold block truncate">
              Total SKUs
            </span>
            {loading ? (
              <div className="h-4 w-10 bg-surface-container rounded animate-pulse mt-1" />
            ) : (
              <div className="flex items-baseline gap-1 mt-0.5">
                <span className="text-base sm:text-lg font-bold text-on-surface">
                  {totalSKUs}
                </span>
                <span className="text-[10px] text-secondary font-medium">Catalog items</span>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2.5 p-3 rounded-xl bg-surface-container-lowest shadow-2xs border border-outline-variant/20">
          <div className="w-8 h-8 rounded-lg bg-secondary-container/40 flex items-center justify-center text-secondary shrink-0">
            <span className="material-symbols-outlined text-[18px]">storefront</span>
          </div>
          <div className="min-w-0">
            <span className="text-[10px] text-on-surface-variant uppercase tracking-wider font-semibold block truncate">
              Live &amp; Published
            </span>
            {loading ? (
              <div className="h-4 w-10 bg-surface-container rounded animate-pulse mt-1" />
            ) : (
              <div className="flex items-baseline gap-1 mt-0.5">
                <span className="text-base sm:text-lg font-bold text-primary">
                  {activeSKUs}
                </span>
                <span className="text-[10px] text-secondary font-medium">Active</span>
              </div>
            )}
          </div>
        </div>

        <div
          onClick={() => setStockFilter(stockFilter === 'low' ? 'all' : 'low')}
          className={`flex items-center gap-2.5 p-3 rounded-xl bg-surface-container-lowest shadow-2xs border cursor-pointer transition-all ${
            stockFilter === 'low' ? 'border-amber-500 ring-2 ring-amber-500/20' : 'border-outline-variant/20'
          }`}
        >
          <div className="w-8 h-8 rounded-lg bg-amber-100 flex items-center justify-center text-amber-800 shrink-0">
            <span className="material-symbols-outlined text-[18px]">warning</span>
          </div>
          <div className="min-w-0">
            <span className="text-[10px] text-on-surface-variant uppercase tracking-wider font-semibold block truncate">
              Low Stock Alert
            </span>
            {loading ? (
              <div className="h-4 w-10 bg-surface-container rounded animate-pulse mt-1" />
            ) : (
              <div className="flex items-baseline gap-1 mt-0.5">
                <span className="text-base sm:text-lg font-bold text-amber-800">
                  {lowStockSKUs}
                </span>
                <span className="text-[10px] text-amber-700 font-medium">&lt; 10 units</span>
              </div>
            )}
          </div>
        </div>

        <div
          onClick={() => setStockFilter(stockFilter === 'out' ? 'all' : 'out')}
          className={`flex items-center gap-2.5 p-3 rounded-xl bg-surface-container-lowest shadow-2xs border cursor-pointer transition-all ${
            stockFilter === 'out' ? 'border-error ring-2 ring-error/20' : 'border-outline-variant/20'
          }`}
        >
          <div className="w-8 h-8 rounded-lg bg-error-container/40 flex items-center justify-center text-error shrink-0">
            <span className="material-symbols-outlined text-[18px]">block</span>
          </div>
          <div className="min-w-0">
            <span className="text-[10px] text-on-surface-variant uppercase tracking-wider font-semibold block truncate">
              Out of Stock
            </span>
            {loading ? (
              <div className="h-4 w-10 bg-surface-container rounded animate-pulse mt-1" />
            ) : (
              <div className="flex items-baseline gap-1 mt-0.5">
                <span className="text-base sm:text-lg font-bold text-error">
                  {outOfStockSKUs}
                </span>
                <span className="text-[10px] text-error font-medium">Restock req.</span>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Section 3: Filter & Search Bar */}
      <div className="bg-surface-container-lowest p-2.5 sm:p-3 rounded-xl shadow-2xs border border-outline-variant/20 flex flex-col md:flex-row items-center justify-between gap-space-sm">
        <form onSubmit={handleSearchSubmit} className="relative w-full md:w-80">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-[16px]">
            search
          </span>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search product name or SKU..."
            className="w-full bg-surface-container-low pl-8 pr-3 py-1.5 rounded-lg text-xs text-on-surface outline-none focus:ring-2 focus:ring-primary"
          />
        </form>

        <div className="flex items-center gap-space-sm w-full md:w-auto overflow-x-auto">
          {/* Category Dropdown */}
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="bg-surface-container-low px-2.5 py-1.5 rounded-lg text-xs text-on-surface outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </select>

          {/* Quick status pills */}
          <div className="flex items-center gap-1 bg-surface-container-low p-1 rounded-lg">
            <button
              onClick={() => setStockFilter('all')}
              className={`px-2.5 py-1 rounded text-xs ${
                stockFilter === 'all'
                  ? 'bg-surface-container-lowest shadow-2xs text-primary font-bold'
                  : 'text-on-surface-variant'
              }`}
            >
              All
            </button>
            <button
              onClick={() => setStockFilter('low')}
              className={`px-2.5 py-1 rounded text-xs ${
                stockFilter === 'low'
                  ? 'bg-amber-100 text-amber-800 font-bold'
                  : 'text-on-surface-variant'
              }`}
            >
              Low Stock
            </button>
            <button
              onClick={() => setStockFilter('out')}
              className={`px-2.5 py-1 rounded text-xs ${
                stockFilter === 'out'
                  ? 'bg-error text-on-error font-bold'
                  : 'text-on-surface-variant'
              }`}
            >
              Out of Stock
            </button>
          </div>
        </div>
      </div>

      {/* Section 4: Products Table */}
      <div className="bg-surface-container-lowest rounded-xl shadow-sm border border-outline-variant/20 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-surface-container-low border-b border-outline-variant/20 text-on-surface-variant text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider">
                <th className="py-2 px-3">Product / SKU</th>
                <th className="py-2 px-3">Category</th>
                <th className="py-2 px-3">Selling Price</th>
                <th className="py-2 px-3">MRP</th>
                <th className="py-2 px-3">Stock Level</th>
                <th className="py-2 px-3">Status</th>
                <th className="py-2 px-3 text-right">Actions</th>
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
                      <div className="h-3.5 bg-surface-container rounded w-14"></div>
                    </td>
                    <td className="py-2 px-3">
                      <div className="h-3.5 bg-surface-container rounded w-12"></div>
                    </td>
                    <td className="py-2 px-3">
                      <div className="h-3.5 bg-surface-container rounded w-16"></div>
                    </td>
                    <td className="py-2 px-3">
                      <div className="h-4 bg-surface-container rounded-full w-14"></div>
                    </td>
                    <td className="py-2 px-3 text-right">
                      <div className="h-6 bg-surface-container rounded-lg w-16 ml-auto"></div>
                    </td>
                  </tr>
                ))
              ) : filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-on-surface-variant text-xs">
                    No products found matching your filter criteria.
                  </td>
                </tr>
              ) : (
                filteredProducts.map((p) => {
                  const isLow = p.stockQuantity <= 10 && p.stockQuantity > 0;
                  const isOut = p.stockQuantity === 0;

                  return (
                    <tr key={p._id} className="hover:bg-surface-container-low/40 transition-colors">
                      {/* Product Thumbnail & Details */}
                      <td className="py-2 px-3">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-md bg-surface-container overflow-hidden shrink-0 border border-outline-variant/30 flex items-center justify-center">
                            {p.images?.[0] ? (
                              <img src={p.images[0]} alt={p.name} className="w-full h-full object-cover" />
                            ) : (
                              <span className="material-symbols-outlined text-outline text-[16px]">
                                image
                              </span>
                            )}
                          </div>
                          <div className="flex flex-col min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-xs font-semibold text-on-surface truncate max-w-xs block">
                                {p.name}
                              </span>
                              {p.brand && (
                                <span className="inline-flex items-center px-1.5 py-0.2 rounded bg-primary/10 text-primary text-[9px] font-bold border border-primary/20">
                                  {p.brand}
                                </span>
                              )}
                              {p.isPopular && (
                                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded bg-amber-100 text-amber-800 text-[9px] font-bold">
                                  ★ Bestseller
                                </span>
                              )}
                              {p.isDailyEssential && (
                                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800 text-[9px] font-bold">
                                  Essential
                                </span>
                              )}
                            </div>
                            <span className="text-[10px] text-on-surface-variant font-mono">
                              {p.unit} • SKU: {p.slug}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Category */}
                      <td className="py-2 px-3">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-surface-container text-on-surface-variant text-[10px] font-medium">
                          {p.category?.name || 'Uncategorized'}
                        </span>
                      </td>

                      {/* Selling Price */}
                      <td className="py-2 px-3 font-bold text-primary text-xs">
                        ₹{p.sellingPrice}
                      </td>

                      {/* MRP */}
                      <td className="py-2 px-3 text-on-surface-variant line-through text-[11px]">
                        ₹{p.mrp}
                      </td>

                      {/* Stock Level */}
                      <td className="py-2 px-3">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`font-semibold text-xs ${
                              isOut ? 'text-error' : isLow ? 'text-amber-700' : 'text-primary'
                            }`}
                          >
                            {p.stockQuantity} {p.unit}
                          </span>
                          <button
                            onClick={() => handleStockRefill(p._id, p.stockQuantity)}
                            title="Quick refill +10"
                            className="p-0.5 rounded bg-surface-container-low hover:bg-secondary-container hover:text-primary transition-colors text-on-surface-variant cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-[14px]">add</span>
                          </button>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-2 px-3">
                        {p.isActive ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-secondary-container text-on-secondary-container text-[10px] font-semibold">
                            <span className="w-1.5 h-1.5 rounded-full bg-secondary"></span>
                            Active
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-surface-container text-on-surface-variant text-[10px]">
                            Inactive
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-2 px-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => onNavigate('product-edit', { product: p })}
                            title="Edit SKU"
                            className="p-1 rounded-lg text-primary hover:bg-primary-fixed transition-colors cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-[16px]">edit</span>
                          </button>
                          <button
                            onClick={() => setProductToDelete(p)}
                            title="Delete SKU"
                            className="p-1 rounded-lg text-error hover:bg-error-container/40 transition-colors cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-[16px]">delete</span>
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

      {/* Delete Product Confirmation Modal */}
      {productToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="w-full max-w-md bg-surface-container-lowest rounded-2xl shadow-2xl overflow-hidden border border-outline-variant/30 animate-in zoom-in-95">
            <div className="p-5 flex flex-col gap-3">
              <div className="w-12 h-12 rounded-xl bg-error-container text-error flex items-center justify-center">
                <span className="material-symbols-outlined text-[26px]">delete_forever</span>
              </div>
              <div>
                <h3 className="text-base font-bold text-on-surface">Delete Product SKU</h3>
                <p className="text-xs text-on-surface-variant mt-1 leading-relaxed">
                  Are you sure you want to permanently delete <strong className="text-on-surface">"{productToDelete.name}"</strong>? This will remove the SKU from the storefront catalog and inventory tracking.
                </p>
                {productToDelete.sellingPrice && (
                  <div className="mt-2 text-xs font-mono text-primary font-bold">
                    Price: ₹{productToDelete.sellingPrice} • Stock: {productToDelete.stockQuantity} {productToDelete.unit}
                  </div>
                )}
              </div>
            </div>

            <div className="px-5 py-3.5 bg-surface-container-low border-t border-outline-variant/20 flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setProductToDelete(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-on-surface hover:bg-surface-container transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={confirmDeleteProduct}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-error text-on-error hover:bg-error/90 transition shadow-xs cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
              >
                <span className="material-symbols-outlined text-[16px]">
                  {isDeleting ? 'progress_activity' : 'delete'}
                </span>
                <span>{isDeleting ? 'Deleting...' : 'Delete SKU'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
