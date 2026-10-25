'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { Product } from '../../lib/types';
import { ProductCard } from '../../components/product/ProductCard';
import { AccountPageLayout } from '../../components/account/AccountPageLayout';

export default function BuyAgainPage() {
  const { user } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [totalPastOrders, setTotalPastOrders] = useState(0);

  useEffect(() => {
    async function loadPastPurchases() {
      if (!user) return;
      setIsLoading(true);
      try {
        const orderRes = await api.getMyOrders();
        if (orderRes.success && orderRes.orders) {
          setTotalPastOrders(orderRes.orders.length);

          // Extract unique product IDs from non-cancelled orders
          const eligibleOrders = orderRes.orders.filter(
            (o: any) => o.orderStatus !== 'Cancelled'
          );

          const orderedProductIds = new Set<string>();
          for (const order of eligibleOrders) {
            for (const item of order.items) {
              if (item.product) {
                orderedProductIds.add(String(item.product));
              }
            }
          }

          if (orderedProductIds.size === 0) {
            setProducts([]);
            setIsLoading(false);
            return;
          }

          // Fetch catalog to get live price, stock and availability
          const catalogRes = await api.getProducts({ limit: 100 });
          if (catalogRes.success && catalogRes.products) {
            const matchedProducts = catalogRes.products.filter((p: Product) =>
              orderedProductIds.has(String(p._id))
            );
            setProducts(matchedProducts);
          }
        }
      } catch (err) {
        console.error('Failed to load buy again items:', err);
      } finally {
        setIsLoading(false);
      }
    }

    loadPastPurchases();
  }, [user]);

  return (
    <AccountPageLayout
      title="Buy Again & Daily Staples"
      description="Quickly reorder your previously purchased fresh milk, fruits, veggies, and pantry staples."
      activeTab="buy-again"
    >
      {isLoading ? (
        <div className="py-24 flex flex-col items-center justify-center text-on-surface-variant">
          <span className="material-symbols-outlined text-[36px] text-primary animate-spin mb-2">
            progress_activity
          </span>
          <p className="font-label-md text-label-md">Loading your frequent purchases...</p>
        </div>
      ) : products.length === 0 ? (
        <div className="bg-surface-container-lowest rounded-3xl border border-surface-container p-12 text-center shadow-xs max-w-lg mx-auto">
          <div className="w-16 h-16 rounded-2xl bg-secondary/15 text-secondary flex items-center justify-center mx-auto mb-4">
            <span className="material-symbols-outlined text-[32px]">repeat</span>
          </div>
          <h3 className="font-headline-sm text-lg font-bold text-on-surface">
            {totalPastOrders === 0 ? 'No past orders yet' : 'No previous staples found'}
          </h3>
          <p className="text-sm text-on-surface-variant mt-1.5 mb-6 max-w-sm mx-auto">
            {totalPastOrders === 0
              ? 'Once you place your first grocery order, your frequently bought daily staples will appear here for 1-click reordering.'
              : 'Items from your past delivered orders will appear here for fast doorstep reordering.'}
          </p>
          <Link
            href="/products"
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-primary text-on-primary hover:bg-primary-container text-xs sm:text-sm font-bold shadow-xs transition-all cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">storefront</span>
            <span>Browse Fresh Groceries</span>
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs text-on-surface-variant">
            <span>Showing {products.length} previously ordered staple{products.length === 1 ? '' : 's'}</span>
            <Link href="/products" className="text-primary hover:underline font-semibold flex items-center gap-1">
              <span>Explore all aisles</span>
              <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4">
            {products.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
        </div>
      )}
    </AccountPageLayout>
  );
}
