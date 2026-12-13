'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { api } from '../../lib/api';
import { connectCustomerSocket } from '../../lib/socket';
import { NotificationItem } from '../../lib/types';
import { AccountPageLayout } from '../../components/account/AccountPageLayout';

export default function NotificationsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isMarkingAll, setIsMarkingAll] = useState(false);

  // Pagination & Filter States
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(6);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [activeTab, setActiveTab] = useState<'all' | 'unread'>('all');

  const loadNotifications = async (targetPage = page, targetLimit = limit, tab = activeTab) => {
    setIsLoading(true);
    try {
      const res = await api.getNotifications({
        page: targetPage,
        limit: targetLimit,
        unreadOnly: tab === 'unread',
      });
      if (res.success && res.notifications) {
        setNotifications(res.notifications);
        setUnreadCount(res.unreadCount || 0);
        if (res.pagination) {
          setTotalPages(res.pagination.pages);
          setTotalCount(res.pagination.total);
          setPage(res.pagination.page);
        } else {
          setTotalCount(res.notifications.length);
          setTotalPages(Math.ceil(res.notifications.length / targetLimit) || 1);
        }
      }
    } catch (err: any) {
      showToast(err.message || 'Failed to fetch notifications', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      loadNotifications(page, limit, activeTab);
    }
  }, [user, page, limit, activeTab]);

  // Real-time incoming notifications
  useEffect(() => {
    if (!user) return;
    const socket = connectCustomerSocket();

    const handleNewNotification = (payload: any) => {
      const notif = payload?.notification;
      if (!notif) return;
      setUnreadCount((c) => c + 1);
      if (page === 1) {
        setNotifications((prev) => [notif, ...prev.filter((n) => n._id !== notif._id)]);
      }
    };

    socket.on('notification:new', handleNewNotification);
    return () => {
      socket.off('notification:new', handleNewNotification);
    };
  }, [user, page]);

  const handleTabChange = (newTab: 'all' | 'unread') => {
    setActiveTab(newTab);
    setPage(1);
  };

  const handleLimitChange = (newLimit: number) => {
    setLimit(newLimit);
    setPage(1);
  };

  const handleMarkAsRead = async (id: string) => {
    try {
      const res = await api.markNotificationAsRead(id);
      if (res.success) {
        setNotifications((prev) =>
          prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
        );
        setUnreadCount((c) => Math.max(0, c - 1));
      }
    } catch (err) {
      console.error('Failed to mark notification as read:', err);
    }
  };

  const handleMarkAllAsRead = async () => {
    if (unreadCount === 0) return;
    setIsMarkingAll(true);
    try {
      const res = await api.markNotificationAsRead('all');
      if (res.success) {
        setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
        setUnreadCount(0);
        showToast('All notifications marked as read', 'success');
      }
    } catch (err: any) {
      showToast(err.message || 'Failed to update notifications', 'error');
    } finally {
      setIsMarkingAll(false);
    }
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'ORDER_STATUS':
        return { icon: 'local_shipping', bg: 'bg-primary/10 text-primary' };
      case 'ORDER_CANCELLED':
        return { icon: 'cancel', bg: 'bg-error-container text-error' };
      case 'NEW_ORDER':
        return { icon: 'receipt_long', bg: 'bg-secondary/15 text-secondary' };
      default:
        return { icon: 'notifications', bg: 'bg-surface-container-high text-on-surface' };
    }
  };

  return (
    <AccountPageLayout
      title="Customer Notifications"
      description="Real-time delivery progress, order milestones, and store updates."
      activeTab="notifications"
      rightAction={
        unreadCount > 0 ? (
          <button
            type="button"
            disabled={isMarkingAll}
            onClick={handleMarkAllAsRead}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-surface-container hover:bg-surface-container-high text-on-surface text-xs font-semibold shadow-2xs transition-all disabled:opacity-50 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">done_all</span>
            <span>{isMarkingAll ? 'Marking...' : 'Mark All as Read'}</span>
          </button>
        ) : null
      }
    >
      {/* Sub-Header Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => handleTabChange('all')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'all'
                ? 'bg-primary text-on-primary shadow-2xs'
                : 'bg-surface-container-low hover:bg-surface-container text-on-surface-variant'
            }`}
          >
            <span>All Notifications</span>
            {activeTab === 'all' && totalCount > 0 && (
              <span className="ml-1.5 px-1.5 py-0.2 rounded-full text-[10px] bg-white/20 text-white">
                {totalCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => handleTabChange('unread')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'unread'
                ? 'bg-primary text-on-primary shadow-2xs'
                : 'bg-surface-container-low hover:bg-surface-container text-on-surface-variant'
            }`}
          >
            <span>Unread Only</span>
            {unreadCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-secondary-container text-on-secondary-container font-extrabold">
                {unreadCount}
              </span>
            )}
          </button>
        </div>

        {/* Rows per page */}
        <div className="flex items-center gap-2 self-end sm:self-auto text-xs text-on-surface-variant">
          <span className="font-medium">Per page:</span>
          <select
            value={limit}
            onChange={(e) => handleLimitChange(Number(e.target.value))}
            className="px-2 py-1 rounded-lg bg-surface-container-low border border-surface-container text-on-surface text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer"
          >
            <option value={5}>5</option>
            <option value={6}>6</option>
            <option value={10}>10</option>
            <option value={20}>20</option>
          </select>
        </div>
      </div>

      {isLoading ? (
        <div className="py-24 flex flex-col items-center justify-center text-on-surface-variant">
          <span className="material-symbols-outlined text-[36px] text-primary animate-spin mb-2">
            progress_activity
          </span>
          <p className="font-label-md text-label-md">Loading your notifications...</p>
        </div>
      ) : notifications.length === 0 ? (
        <div className="bg-surface-container-lowest rounded-3xl border border-surface-container p-12 text-center shadow-xs max-w-lg mx-auto">
          <div className="w-16 h-16 rounded-2xl bg-amber-500/10 text-amber-600 flex items-center justify-center mx-auto mb-4">
            <span className="material-symbols-outlined text-[32px]">notifications_none</span>
          </div>
          <h3 className="font-headline-sm text-lg font-bold text-on-surface">
            {activeTab === 'unread' ? 'No unread notifications' : 'No notifications yet'}
          </h3>
          <p className="text-sm text-on-surface-variant mt-1.5 mb-6 max-w-sm mx-auto">
            {activeTab === 'unread'
              ? 'You have caught up with all your grocery order updates.'
              : 'You will receive live delivery updates here as soon as you place an order.'}
          </p>
          <Link
            href="/products"
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-primary text-on-primary hover:bg-primary-container text-xs sm:text-sm font-bold shadow-xs transition-all cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">shopping_basket</span>
            <span>Shop Groceries</span>
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="bg-surface-container-lowest rounded-3xl border border-surface-container shadow-xs divide-y divide-surface-container overflow-hidden">
            {notifications.map((notif) => {
              const { icon, bg } = getNotificationIcon(notif.type);
              return (
                <div
                  key={notif._id}
                  className={`p-4 sm:p-5 flex items-start gap-4 transition-colors ${
                    !notif.isRead ? 'bg-primary/[0.02]' : 'hover:bg-surface-container-low/50'
                  }`}
                >
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${bg}`}
                  >
                    <span className="material-symbols-outlined text-[20px]">{icon}</span>
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <h4
                        className={`font-label-md text-xs sm:text-sm ${
                          !notif.isRead ? 'font-bold text-on-surface' : 'font-semibold text-on-surface'
                        }`}
                      >
                        {notif.title}
                      </h4>
                      <span className="text-[11px] text-on-surface-variant shrink-0">
                        {new Date(notif.createdAt).toLocaleDateString('en-IN', {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>

                    <p className="text-xs text-on-surface-variant mt-1 leading-relaxed">
                      {notif.message}
                    </p>

                    <div className="mt-2.5 flex items-center gap-3">
                      {notif.referenceId && (
                        <Link
                          href={`/orders/tracking?id=${notif.referenceId}`}
                          onClick={() => {
                            if (!notif.isRead) handleMarkAsRead(notif._id);
                          }}
                          className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline"
                        >
                          <span>View Order Details</span>
                          <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
                        </Link>
                      )}

                      {!notif.isRead && (
                        <button
                          type="button"
                          onClick={() => handleMarkAsRead(notif._id)}
                          className="text-[11px] font-semibold text-on-surface-variant hover:text-primary transition-colors cursor-pointer"
                        >
                          Mark as read
                        </button>
                      )}
                    </div>
                  </div>

                  {!notif.isRead && (
                    <span className="w-2 h-2 rounded-full bg-primary shrink-0 mt-2" title="Unread" />
                  )}
                </div>
              );
            })}
          </div>

          {/* Pagination Controls Bar */}
          {totalPages > 1 && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 px-2 border-t border-surface-container">
              <span className="text-xs text-on-surface-variant">
                Showing{' '}
                <strong className="text-on-surface">{(page - 1) * limit + 1}</strong> to{' '}
                <strong className="text-on-surface">
                  {Math.min(page * limit, totalCount)}
                </strong>{' '}
                of <strong className="text-on-surface">{totalCount}</strong> notifications
              </span>

              <div className="flex items-center gap-1.5 self-center sm:self-auto">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="px-3 py-1.5 rounded-xl bg-surface-container-low hover:bg-surface-container text-on-surface text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer flex items-center gap-1 border border-surface-container"
                >
                  <span className="material-symbols-outlined text-[16px]">chevron_left</span>
                  <span>Previous</span>
                </button>

                {Array.from({ length: totalPages }).map((_, idx) => {
                  const pNum = idx + 1;
                  const isCurrent = pNum === page;
                  if (totalPages > 6 && Math.abs(pNum - page) > 2 && pNum !== 1 && pNum !== totalPages) {
                    if (pNum === 2 || pNum === totalPages - 1) {
                      return (
                        <span key={pNum} className="px-1 text-xs text-outline">
                          ...
                        </span>
                      );
                    }
                    return null;
                  }
                  return (
                    <button
                      key={pNum}
                      type="button"
                      onClick={() => setPage(pNum)}
                      className={`w-8 h-8 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        isCurrent
                          ? 'bg-primary text-on-primary shadow-xs'
                          : 'bg-surface-container-low hover:bg-surface-container text-on-surface border border-surface-container'
                      }`}
                    >
                      {pNum}
                    </button>
                  );
                })}

                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="px-3 py-1.5 rounded-xl bg-surface-container-low hover:bg-surface-container text-on-surface text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer flex items-center gap-1 border border-surface-container"
                >
                  <span>Next</span>
                  <span className="material-symbols-outlined text-[16px]">chevron_right</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </AccountPageLayout>
  );
}
