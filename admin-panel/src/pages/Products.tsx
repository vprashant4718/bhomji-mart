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
        <div className="flex flex-col gap-1 max-w-2xl">
          <div className="flex items-center gap-space-xs">
            <h1 className="font-headline-lg text-headline-lg text-primary tracking-tight">Products</h1>
            <span className="bg-primary-fixed text-on-primary-fixed px-2 py-0.5 rounded-full font-label-sm text-label-sm font-semibold">
              SKU Console
            </span>
          </div>
          <p className="font-body-md text-body-md text-on-surface-variant">
            Manage store catalog, SKU availability, inventory levels, and omnichannel pricing for{' '}
            <span className="font-title-md text-primary font-medium">Indiranagar Hub #04</span>
          </p>
        </div>

        {/* Actions Group */}
        <div className="flex flex-wrap items-center gap-space-sm">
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
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-surface-container-lowest text-on-surface hover:bg-surface-container transition-colors shadow-sm font-label-md text-label-md cursor-pointer border border-outline-variant/30"
          >
            <span className="material-symbols-outlined text-[18px] text-on-surface-variant">
              file_download
            </span>
            <span>Export CSV</span>
          </button>
          <button
            onClick={() => onNavigate('inventory')}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-surface-container-lowest text-on-surface hover:bg-surface-container transition-colors shadow-sm font-label-md text-label-md cursor-pointer border border-outline-variant/30"
          >
            <span className="material-symbols-outlined text-[18px] text-on-surface-variant">layers</span>
            <span>Bulk Stock</span>
          </button>
          <button
            onClick={() => onNavigate('product-edit')}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-on-primary hover:bg-primary-container transition-all shadow-md font-label-md text-label-md cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">add</span>
            <span>Add Product</span>
          </button>
        </div>
      </header>

      {/* Section 2: Header Metric Chips / Quick Stats Bar */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-space-md">
        <div className="flex items-center gap-space-md p-space-md rounded-xl bg-surface-container-lowest shadow-sm border border-outline-variant/20">
          <div className="w-12 h-12 rounded-lg bg-surface-container flex items-center justify-center text-primary">
            <span className="material-symbols-outlined text-[26px]">inventory_2</span>
          </div>
          <div>
            <span className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider block">
              Total SKUs
            </span>
            <div className="flex items-baseline gap-1 mt-0.5">
              <span className="font-headline-md text-headline-md text-on-surface font-bold">
                {totalSKUs}
              </span>
              <span className="font-body-sm text-[11px] text-secondary font-medium">Catalog items</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-space-md p-space-md rounded-xl bg-surface-container-lowest shadow-sm border border-outline-variant/20">
          <div className="w-12 h-12 rounded-lg bg-secondary-container/40 flex items-center justify-center text-secondary">
            <span className="material-symbols-outlined text-[26px]">storefront</span>
          </div>
          <div>
            <span className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider block">
              Live &amp; Published
            </span>
            <div className="flex items-baseline gap-1 mt-0.5">
              <span className="font-headline-md text-headline-md text-primary font-bold">
                {activeSKUs}
              </span>
              <span className="font-body-sm text-[11px] text-secondary font-medium">Active</span>
            </div>
          </div>
        </div>

        <div
          onClick={() => setStockFilter(stockFilter === 'low' ? 'all' : 'low')}
          className={`flex items-center gap-space-md p-space-md rounded-xl bg-surface-container-lowest shadow-sm border cursor-pointer transition-all ${
            stockFilter === 'low' ? 'border-amber-500 ring-2 ring-amber-500/20' : 'border-outline-variant/20'
          }`}
        >
          <div className="w-12 h-12 rounded-lg bg-amber-100 flex items-center justify-center text-amber-800">
            <span className="material-symbols-outlined text-[26px]">warning</span>
          </div>
          <div>
            <span className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider block">
              Low Stock Alert
            </span>
            <div className="flex items-baseline gap-1 mt-0.5">
              <span className="font-headline-md text-headline-md text-amber-800 font-bold">
                {lowStockSKUs}
              </span>
              <span className="font-body-sm text-[11px] text-amber-700 font-medium">&lt; 10 units</span>
            </div>
          </div>
        </div>

        <div
          onClick={() => setStockFilter(stockFilter === 'out' ? 'all' : 'out')}
          className={`flex items-center gap-space-md p-space-md rounded-xl bg-surface-container-lowest shadow-sm border cursor-pointer transition-all ${
            stockFilter === 'out' ? 'border-error ring-2 ring-error/20' : 'border-outline-variant/20'
          }`}
        >
          <div className="w-12 h-12 rounded-lg bg-error-container/40 flex items-center justify-center text-error">
            <span className="material-symbols-outlined text-[26px]">block</span>
          </div>
          <div>
            <span className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider block">
              Out of Stock
            </span>
            <div className="flex items-baseline gap-1 mt-0.5">
              <span className="font-headline-md text-headline-md text-error font-bold">
                {outOfStockSKUs}
              </span>
              <span className="font-body-sm text-[11px] text-error font-medium">Restock req.</span>
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: Filter & Search Bar */}
      <div className="bg-surface-container-lowest p-space-md rounded-xl shadow-sm border border-outline-variant/20 flex flex-col md:flex-row items-center justify-between gap-space-md">
        <form onSubmit={handleSearchSubmit} className="relative w-full md:w-80">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-[18px]">
            search
          </span>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search product name or SKU..."
            className="w-full bg-surface-container-low pl-9 pr-4 py-2 rounded-lg text-body-md font-body-md text-on-surface outline-none focus:ring-2 focus:ring-primary"
          />
        </form>

        <div className="flex items-center gap-space-sm w-full md:w-auto overflow-x-auto">
          {/* Category Dropdown */}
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

          {/* Quick status pills */}
          <div className="flex items-center gap-1 bg-surface-container-low p-1 rounded-lg">
            <button
              onClick={() => setStockFilter('all')}
              className={`px-3 py-1 rounded font-label-sm text-label-sm ${
                stockFilter === 'all'
                  ? 'bg-surface-container-lowest shadow-xs text-primary font-bold'
                  : 'text-on-surface-variant'
              }`}
            >
              All
            </button>
            <button
              onClick={() => setStockFilter('low')}
              className={`px-3 py-1 rounded font-label-sm text-label-sm ${
                stockFilter === 'low'
                  ? 'bg-amber-100 text-amber-800 font-bold'
                  : 'text-on-surface-variant'
              }`}
            >
              Low Stock
            </button>
            <button
              onClick={() => setStockFilter('out')}
              className={`px-3 py-1 rounded font-label-sm text-label-sm ${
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
          <table className="w-full text-left font-body-sm text-body-sm">
            <thead>
              <tr className="bg-surface-container-low border-b border-outline-variant/20 text-on-surface-variant font-label-sm uppercase tracking-wider">
                <th className="py-3 px-space-md">Product / SKU</th>
                <th className="py-3 px-space-md">Category</th>
                <th className="py-3 px-space-md">Selling Price</th>
                <th className="py-3 px-space-md">MRP</th>
                <th className="py-3 px-space-md">Stock Level</th>
                <th className="py-3 px-space-md">Status</th>
                <th className="py-3 px-space-md text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/10">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-on-surface-variant">
                    Loading catalog items...
                  </td>
                </tr>
              ) : filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-on-surface-variant">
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
                      <td className="py-3 px-space-md">
                        <div className="flex items-center gap-space-sm">
                          <div className="w-12 h-12 rounded-lg bg-surface-container overflow-hidden shrink-0 border border-outline-variant/30 flex items-center justify-center">
                            {p.images?.[0] ? (
                              <img src={p.images[0]} alt={p.name} className="w-full h-full object-cover" />
                            ) : (
                              <span className="material-symbols-outlined text-outline text-[20px]">
                                image
                              </span>
                            )}
                          </div>
                          <div className="flex flex-col min-w-0">
                            <span className="font-title-md text-body-md text-on-surface font-semibold truncate max-w-xs">
                              {p.name}
                            </span>
                            <span className="font-body-sm text-[12px] text-on-surface-variant">
                              {p.unit} • SKU: {p.slug}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Category */}
                      <td className="py-3 px-space-md">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-surface-container text-on-surface-variant font-label-sm text-[11px]">
                          {p.category?.name || 'Uncategorized'}
                        </span>
                      </td>

                      {/* Selling Price */}
                      <td className="py-3 px-space-md font-bold text-primary text-[15px]">
                        ₹{p.sellingPrice}
                      </td>

                      {/* MRP */}
                      <td className="py-3 px-space-md text-on-surface-variant line-through">
                        ₹{p.mrp}
                      </td>

                      {/* Stock Level */}
                      <td className="py-3 px-space-md">
                        <div className="flex items-center gap-2">
                          <span
                            className={`font-semibold ${
                              isOut ? 'text-error' : isLow ? 'text-amber-700' : 'text-primary'
                            }`}
                          >
                            {p.stockQuantity} {p.unit}
                          </span>
                          <button
                            onClick={() => handleStockRefill(p._id, p.stockQuantity)}
                            title="Quick refill +10"
                            className="p-1 rounded bg-surface-container-low hover:bg-secondary-container hover:text-primary transition-colors text-on-surface-variant cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-[14px]">add</span>
                          </button>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-3 px-space-md">
                        {p.isActive ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-secondary-container text-on-secondary-container font-label-sm text-[11px] font-semibold">
                            <span className="w-1.5 h-1.5 rounded-full bg-secondary"></span>
                            Active
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-surface-container text-on-surface-variant font-label-sm text-[11px]">
                            Inactive
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-space-md text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => onNavigate('product-edit', { product: p })}
                            title="Edit SKU"
                            className="p-1.5 rounded-lg text-primary hover:bg-primary-fixed transition-colors cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-[18px]">edit</span>
                          </button>
                          <button
                            onClick={() => handleDelete(p._id)}
                            disabled={deletingId === p._id}
                            title="Delete SKU"
                            className="p-1.5 rounded-lg text-error hover:bg-error-container transition-colors cursor-pointer disabled:opacity-40"
                          >
                            <span className="material-symbols-outlined text-[18px]">delete</span>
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
