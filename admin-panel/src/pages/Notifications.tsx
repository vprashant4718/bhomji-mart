import React, { useState, useEffect } from 'react';
import { apiGetNotifications, apiMarkNotificationRead } from '../lib/api';
import type { AdminTab } from '../components/AdminLayout';

interface NotificationsProps {
  onNavigate?: (tab: AdminTab, params?: any) => void;
}

export const Notifications: React.FC<NotificationsProps> = ({ onNavigate }) => {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const res = await apiGetNotifications();
      if (res.success && res.notifications) {
        setNotifications(res.notifications);
      }
    } catch (err) {
      console.error('Failed to load notifications:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const handleMarkRead = async (id: string) => {
    try {
      await apiMarkNotificationRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
      );
    } catch (err) {
      console.error('Failed to mark notification as read:', err);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await apiMarkNotificationRead('all');
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch (err) {
      console.error('Failed to mark all notifications as read:', err);
    }
  };

  const filtered =
    filter === 'unread' ? notifications.filter((n) => !n.isRead) : notifications;
  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <div className="space-y-space-lg max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display-md font-bold text-on-surface tracking-tight">
            Store Notifications
          </h1>
          <p className="text-body-md text-on-surface-variant mt-0.5">
            Live order alerts, stock warnings, and store activity logs.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg bg-surface-container-low p-1 border border-outline-variant/20">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`px-3 py-1 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                filter === 'all'
                  ? 'bg-surface-container-lowest text-primary shadow-2xs'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              All ({notifications.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter('unread')}
              className={`px-3 py-1 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                filter === 'unread'
                  ? 'bg-surface-container-lowest text-primary shadow-2xs'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              Unread ({unreadCount})
            </button>
          </div>

          {unreadCount > 0 && (
            <button
              type="button"
              onClick={handleMarkAllRead}
              className="px-3 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-bold hover:bg-primary-container cursor-pointer transition-colors"
            >
              Mark all read
            </button>
          )}
        </div>
      </div>

      <div className="bg-surface-container-lowest rounded-xl border border-outline-variant/20 divide-y divide-outline-variant/10 overflow-hidden shadow-2xs">
        {loading ? (
          <div className="p-8 text-center text-on-surface-variant text-sm">
            Loading notifications...
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <span className="material-symbols-outlined text-4xl text-on-surface-variant/40">
              notifications_off
            </span>
            <p className="text-sm font-semibold text-on-surface">
              {filter === 'unread' ? 'No unread notifications' : 'No notifications yet'}
            </p>
          </div>
        ) : (
          filtered.map((n) => (
            <div
              key={n._id}
              className={`p-4 flex items-start justify-between gap-4 transition-colors ${
                !n.isRead ? 'bg-primary-fixed/15' : 'hover:bg-surface-container-low/50'
              }`}
            >
              <div className="flex items-start gap-3">
                <div
                  className={`mt-0.5 w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                    !n.isRead
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface-container text-on-surface-variant'
                  }`}
                >
                  <span className="material-symbols-outlined text-[18px]">
                    {['NEW_ORDER', 'ORDER_CANCELLED', 'ORDER_STATUS', 'order'].includes(n.type)
                      ? 'shopping_bag'
                      : 'notifications'}
                  </span>
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-on-surface">
                      {n.title || 'Store Alert'}
                    </p>
                    {!n.isRead && (
                      <span className="w-2 h-2 rounded-full bg-primary inline-block" />
                    )}
                  </div>
                  <p className="text-xs text-on-surface-variant mt-0.5">{n.message}</p>
                  <p className="text-[11px] text-on-surface-variant/70 mt-1">
                    {n.createdAt ? new Date(n.createdAt).toLocaleString() : ''}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {(n.referenceId || n.order?._id || n.relatedOrder) && onNavigate && (
                  <button
                    type="button"
                    onClick={() =>
                      onNavigate('orders', {
                        orderId: n.referenceId || n.order?._id || n.relatedOrder,
                      })
                    }
                    className="px-2.5 py-1 rounded-md border border-outline-variant/30 text-xs font-semibold text-primary hover:bg-primary-fixed/20 cursor-pointer"
                  >
                    View Order
                  </button>
                )}
                {!n.isRead && (
                  <button
                    type="button"
                    onClick={() => handleMarkRead(n._id)}
                    className="px-2.5 py-1 rounded-md bg-surface-container hover:bg-surface-container-high text-xs font-semibold text-on-surface cursor-pointer"
                  >
                    Mark read
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
