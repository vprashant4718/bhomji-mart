import React, { useState, useEffect } from 'react';
import {
  apiGetAdminProducts,
  apiGetAdminCategories,
  apiDeleteProduct,
  apiUpdateStock,
} from '../lib/api';
import type { AdminTab } from '../components/AdminLayout';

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
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [prodRes, catRes] = await Promise.all([
        apiGetAdminProducts({
          search: search || undefined,
          category: selectedCategory || undefined,
        }),
        apiGetAdminCategories(),
      ]);

      if (prodRes.success) setProducts(prodRes.products || []);
      if (catRes.success) setCategories(catRes.categories || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [selectedCategory]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchData();
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this product SKU?')) return;
    try {
      setDeletingId(id);
      await apiDeleteProduct(id);
      setProducts((prev) => prev.filter((p) => p._id !== id));
    } catch (err: any) {
      alert(err.message || 'Error deleting product');
    } finally {
      setDeletingId(null);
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

  const filteredProducts = products.filter((p) => {
    if (stockFilter === 'low') return p.stockQuantity <= 10 && p.stockQuantity > 0;
    if (stockFilter === 'out') return p.stockQuantity === 0;
    return true;
  });

  const totalSKUs = products.length;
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
                            onClick={() => handleDelete(p._id)}
                            disabled={deletingId === p._id}
                            title="Delete SKU"
                            className="p-1 rounded-lg text-error hover:bg-error-container/40 transition-colors cursor-pointer disabled:opacity-50"
                          >
                            <span className="material-symbols-outlined text-[16px]">
                              {deletingId === p._id ? 'hourglass_top' : 'delete'}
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
      </div>
    </div>
  );
};
