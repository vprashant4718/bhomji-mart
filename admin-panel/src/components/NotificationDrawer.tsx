import React, { useState, useEffect } from 'react';
import { apiGetNotifications, apiMarkNotificationRead } from '../lib/api';

interface NotificationItem {
  _id: string;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  order?: {
    _id: string;
    orderNumber: string;
    total: number;
  };
  createdAt: string;
}

interface NotificationDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectOrder?: (orderId: string) => void;
}

export const NotificationDrawer: React.FC<NotificationDrawerProps> = ({
  isOpen,
  onClose,
  onSelectOrder,
}) => {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(false);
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
    if (isOpen) {
      fetchNotifications();
    }
  }, [isOpen]);

  const markRead = async (id: string) => {
    try {
      await apiMarkNotificationRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
      );
    } catch (err) {
      console.error(err);
    }
  };

  const markAllRead = async () => {
    const unread = notifications.filter((n) => !n.isRead);
    for (const n of unread) {
      await apiMarkNotificationRead(n._id).catch(() => {});
    }
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  if (!isOpen) return null;

  const filtered = notifications.filter((n) => (filter === 'unread' ? !n.isRead : true));
  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-xs transition-opacity animate-in fade-in">
      <div
        className="w-full max-w-md bg-surface-container-lowest h-full shadow-2xl flex flex-col justify-between overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-space-lg border-b border-outline-variant/30 flex items-center justify-between bg-surface-container-low">
          <div className="flex items-center gap-space-sm">
            <div className="w-9 h-9 rounded-lg bg-primary-container text-on-primary flex items-center justify-center">
              <span className="material-symbols-outlined text-[20px]">notifications</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-title-md text-title-md text-on-surface">Store Alerts</h3>
                {unreadCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-error text-on-error font-label-sm text-[11px]">
                    {unreadCount} new
                  </span>
                )}
              </div>
              <p className="font-body-sm text-body-sm text-on-surface-variant">Live operations & dispatch</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-surface-container text-on-surface-variant hover:text-on-surface"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* Toolbar */}
        <div className="px-space-lg py-space-sm bg-surface-container flex items-center justify-between">
          <div className="flex items-center gap-1">
            <button
              onClick={() => setFilter('all')}
              className={`px-3 py-1 rounded-md font-label-sm text-label-sm ${
                filter === 'all'
                  ? 'bg-primary text-on-primary font-bold'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              All ({notifications.length})
            </button>
            <button
              onClick={() => setFilter('unread')}
              className={`px-3 py-1 rounded-md font-label-sm text-label-sm ${
                filter === 'unread'
                  ? 'bg-primary text-on-primary font-bold'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              Unread ({unreadCount})
            </button>
          </div>
          {unreadCount > 0 && (
            <button
              onClick={markAllRead}
              className="text-secondary font-label-sm text-label-sm hover:underline flex items-center gap-1"
            >
              <span className="material-symbols-outlined text-[16px]">done_all</span>
              Mark read
            </button>
          )}
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto p-space-md space-y-2">
          {loading ? (
            <div className="p-space-xl text-center text-on-surface-variant font-body-sm">
              Loading alerts...
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-space-xl text-center flex flex-col items-center justify-center text-on-surface-variant gap-2">
              <span className="material-symbols-outlined text-[36px] text-secondary">check_circle</span>
              <p className="font-title-md text-title-md text-on-surface">All caught up!</p>
              <p className="font-body-sm text-body-sm">No notifications require action.</p>
            </div>
          ) : (
            filtered.map((item) => (
              <div
                key={item._id}
                className={`p-space-md rounded-xl border transition-all ${
                  item.isRead
                    ? 'bg-surface-container-lowest border-outline-variant/30 text-on-surface-variant'
                    : 'bg-primary-fixed/20 border-secondary/40 shadow-xs'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-2 h-2 rounded-full ${
                        item.isRead ? 'bg-outline' : 'bg-secondary animate-pulse'
                      }`}
                    ></span>
                    <span className="font-label-md text-label-md font-semibold text-on-surface">
                      {item.title}
                    </span>
                  </div>
                  <span className="font-body-sm text-[11px] text-on-surface-variant">
                    {new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">{item.message}</p>

                <div className="mt-2.5 pt-2 border-t border-outline-variant/20 flex items-center justify-between">
                  {(item.order?._id || ((item as any).referenceId && ['NEW_ORDER', 'ORDER_CANCELLED', 'ORDER_STATUS'].includes(item.type))) && onSelectOrder ? (
                    <button
                      onClick={() => {
                        const targetId = item.order?._id || (item as any).referenceId;
                        if (targetId) onSelectOrder(targetId);
                        if (!item.isRead) markRead(item._id);
                        onClose();
                      }}
                      className="inline-flex items-center gap-1 font-label-sm text-label-sm text-primary hover:underline font-semibold cursor-pointer"
                    >
                      <span>{item.order?.orderNumber ? `View Order #${item.order.orderNumber}` : 'View Order'}</span>
                      <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
                    </button>
                  ) : (
                    <div></div>
                  )}

                  {!item.isRead && (
                    <button
                      onClick={() => markRead(item._id)}
                      className="font-label-sm text-[11px] text-secondary hover:text-primary font-medium"
                    >
                      Mark read
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="p-space-md bg-surface-container-low border-t border-outline-variant/30 flex items-center justify-between">
          <div className="flex items-center gap-1.5 font-label-sm text-label-sm text-on-surface-variant">
            <span className="w-2 h-2 rounded-full bg-secondary"></span>
            <span>SSE Realtime Hub Sync</span>
          </div>
          <button
            onClick={fetchNotifications}
            className="p-1.5 rounded-lg hover:bg-surface-container text-on-surface-variant flex items-center gap-1 font-label-sm text-label-sm"
          >
            <span className="material-symbols-outlined text-[16px]">refresh</span>
            <span>Refresh</span>
          </button>
        </div>
      </div>
    </div>
  );
};
