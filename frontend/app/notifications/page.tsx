'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { api } from '../../lib/api';
import { NotificationItem } from '../../lib/types';
import { AccountPageLayout } from '../../components/account/AccountPageLayout';

export default function NotificationsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isMarkingAll, setIsMarkingAll] = useState(false);

  const loadNotifications = async () => {
    setIsLoading(true);
    try {
      const res = await api.getNotifications({ limit: 50 });
      if (res.success && res.notifications) {
        setNotifications(res.notifications);
        setUnreadCount(res.unreadCount || 0);
      }
    } catch (err: any) {
      showToast(err.message || 'Failed to fetch notifications', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      loadNotifications();
    }
  }, [user]);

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
            No notifications yet
          </h3>
          <p className="text-sm text-on-surface-variant mt-1.5 mb-6 max-w-sm mx-auto">
            You will receive live delivery updates here as soon as you place an order.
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
                        href={`/orders/${notif.referenceId}`}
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
      )}
    </AccountPageLayout>
  );
}
