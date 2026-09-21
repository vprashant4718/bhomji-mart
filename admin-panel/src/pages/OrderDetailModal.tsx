import React, { useState } from 'react';
import { apiUpdateOrderStatus } from '../lib/api';

interface OrderDetailModalProps {
  order: any;
  onClose: () => void;
  onStatusUpdated: () => void;
}

export const OrderDetailModal: React.FC<OrderDetailModalProps> = ({
  order,
  onClose,
  onStatusUpdated,
}) => {
  const [updating, setUpdating] = useState(false);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');

  if (!order) return null;

  const getNextStatus = (current: string): string | null => {
    switch (current) {
      case 'Pending':
        return 'Confirmed';
      case 'Confirmed':
        return 'Preparing';
      case 'Preparing':
        return 'Out for Delivery';
      case 'Out for Delivery':
        return 'Delivered';
      default:
        return null;
    }
  };

  const nextStatus = getNextStatus(order.orderStatus);

  const handleAdvance = async () => {
    if (!nextStatus) return;
    try {
      setUpdating(true);
      await apiUpdateOrderStatus(order._id, nextStatus);
      onStatusUpdated();
    } catch (err: any) {
      alert(err.message || 'Error updating order status');
    } finally {
      setUpdating(false);
    }
  };

  const handleCancel = async () => {
    try {
      setUpdating(true);
      await apiUpdateOrderStatus(order._id, 'Cancelled', cancelReason || 'Cancelled by store admin');
      setCancelModalOpen(false);
      onStatusUpdated();
    } catch (err: any) {
      alert(err.message || 'Error cancelling order');
    } finally {
      setUpdating(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const statusColors: Record<string, string> = {
    Pending: 'bg-amber-100 text-amber-800',
    Confirmed: 'bg-blue-100 text-blue-800',
    Preparing: 'bg-purple-100 text-purple-800',
    'Out for Delivery': 'bg-orange-100 text-orange-800',
    Delivered: 'bg-secondary-container text-on-secondary-container',
    Cancelled: 'bg-error-container text-error',
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto print:p-0 print:bg-white">
      <div className="w-full max-w-5xl bg-surface-container-lowest rounded-2xl shadow-2xl overflow-hidden border border-outline-variant/30 flex flex-col my-8 print:border-none print:shadow-none print:my-0">
        {/* Header Bar */}
        <div className="p-space-lg bg-surface-container-low border-b border-outline-variant/20 flex flex-col sm:flex-row sm:items-center justify-between gap-space-md print:hidden">
          <div className="flex items-center gap-space-sm">
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-surface-container text-on-surface-variant hover:text-on-surface cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]">arrow_back</span>
            </button>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-headline-sm text-headline-sm text-on-surface font-bold">
                  Order #{order.orderNumber}
                </h2>
                <span
                  className={`px-2.5 py-0.5 rounded-full font-label-sm text-[11px] font-semibold ${
                    statusColors[order.orderStatus] || 'bg-surface-container text-on-surface-variant'
                  }`}
                >
                  {order.orderStatus}
                </span>
              </div>
              <p className="font-body-sm text-[12px] text-on-surface-variant">
                Placed on {new Date(order.createdAt).toLocaleString()} • Indiranagar Hub #04
              </p>
            </div>
          </div>

          {/* Quick Action Deck */}
          <div className="flex items-center gap-space-xs flex-wrap">
            <button
              onClick={handlePrint}
              className="flex items-center gap-1 px-3.5 py-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface font-label-md text-label-md transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">print</span>
              <span>Print Slip &amp; Invoice</span>
            </button>

            {order.orderStatus !== 'Delivered' && order.orderStatus !== 'Cancelled' && (
              <button
                onClick={() => setCancelModalOpen(true)}
                className="flex items-center gap-1 px-3.5 py-2 rounded-lg bg-error-container text-error hover:bg-error-container/80 transition-colors font-label-md text-label-md cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">cancel</span>
                <span>Cancel</span>
              </button>
            )}

            {nextStatus && (
              <button
                onClick={handleAdvance}
                disabled={updating}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary hover:bg-primary-container text-on-primary transition-colors font-label-md text-label-md shadow-md cursor-pointer disabled:opacity-50"
              >
                <span className="material-symbols-outlined text-[18px]">local_shipping</span>
                <span>Advance: {nextStatus}</span>
              </button>
            )}
          </div>
        </div>

        {/* Printable Packing Slip / Details Body */}
        <div className="p-space-lg grid grid-cols-1 lg:grid-cols-12 gap-space-lg">
          {/* LEFT: Items Picking List (7 COLS) */}
          <div className="lg:col-span-7 flex flex-col gap-space-md">
            {/* Cold-Chain Alert Banner */}
            <div className="bg-secondary-fixed/20 p-space-md rounded-xl flex items-center gap-space-md border border-secondary/30">
              <span className="material-symbols-outlined text-secondary text-[24px]">ac_unit</span>
              <div>
                <div className="font-title-md text-body-md text-on-surface font-semibold">
                  Cold-Chain Protocol Bay #03 Active
                </div>
                <div className="font-body-sm text-[12px] text-on-surface-variant">
                  Produce &amp; dairy packed in thermal insulated totes with temperature monitor
                </div>
              </div>
            </div>

            {/* Order Items Table */}
            <div className="bg-surface-container-lowest rounded-xl border border-outline-variant/20 overflow-hidden shadow-xs">
              <div className="p-space-md bg-surface-container-low border-b border-outline-variant/20 flex items-center justify-between">
                <span className="font-title-md text-body-md text-on-surface font-bold">
                  Ordered Items ({order.items?.length || 0})
                </span>
                <span className="font-label-sm text-[11px] text-secondary font-semibold">
                  Picking Verified
                </span>
              </div>

              <div className="divide-y divide-outline-variant/10">
                {order.items?.map((item: any, idx: number) => (
                  <div key={idx} className="p-space-md flex items-center justify-between gap-space-md">
                    <div className="flex items-center gap-space-sm min-w-0">
                      <div className="w-12 h-12 rounded-lg bg-surface-container overflow-hidden shrink-0 border border-outline-variant/30 flex items-center justify-center">
                        {item.image ? (
                          <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                        ) : (
                          <span className="material-symbols-outlined text-outline text-[20px]">
                            nutrition
                          </span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <span className="font-title-md text-body-md text-on-surface font-semibold block truncate">
                          {item.name}
                        </span>
                        <span className="font-body-sm text-[12px] text-on-surface-variant">
                          {item.unit} • ₹{item.price} each
                        </span>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="font-body-sm text-on-surface-variant block">
                        Qty: <strong className="text-on-surface font-bold">{item.quantity}</strong>
                      </span>
                      <span className="font-title-md text-body-md text-primary font-bold">
                        ₹{item.price * item.quantity}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* RIGHT: Customer, Shipping & Payment Summary (5 COLS) */}
          <div className="lg:col-span-5 flex flex-col gap-space-md">
            {/* Customer Details */}
            <div className="bg-surface-container-lowest p-space-md rounded-xl border border-outline-variant/20 shadow-xs flex flex-col gap-2">
              <div className="flex items-center gap-2 border-b border-outline-variant/20 pb-2">
                <span className="material-symbols-outlined text-primary text-[20px]">person</span>
                <span className="font-title-md text-body-md text-on-surface font-bold">
                  Customer &amp; Delivery Address
                </span>
              </div>

              <div className="space-y-1 font-body-sm text-body-sm">
                <div className="font-semibold text-on-surface">
                  {order.shippingAddress?.recipientName || order.customer?.name || 'Valued Customer'}
                </div>
                <div className="text-secondary font-medium flex items-center gap-1">
                  <span className="material-symbols-outlined text-[16px]">call</span>
                  <span>{order.shippingAddress?.phone || order.customer?.phone}</span>
                </div>
                <div className="text-on-surface-variant mt-1 leading-relaxed">
                  {order.shippingAddress?.streetAddress}
                  {order.shippingAddress?.landmark && `, Near ${order.shippingAddress?.landmark}`}
                  <br />
                  {order.shippingAddress?.city}, {order.shippingAddress?.state} -{' '}
                  <strong className="text-on-surface font-bold">{order.shippingAddress?.pincode}</strong>
                </div>
              </div>
            </div>

            {/* Payment & Invoice Breakdown */}
            <div className="bg-surface-container-lowest p-space-md rounded-xl border border-outline-variant/20 shadow-xs flex flex-col gap-space-sm">
              <div className="flex items-center justify-between border-b border-outline-variant/20 pb-2">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary text-[20px]">receipt_long</span>
                  <span className="font-title-md text-body-md text-on-surface font-bold">
                    Billing Breakdown
                  </span>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full font-label-sm text-[11px] font-semibold ${
                    order.paymentStatus === 'Paid'
                      ? 'bg-secondary-container text-on-secondary-container'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {order.paymentStatus}
                </span>
              </div>

              <div className="space-y-1.5 font-body-sm text-body-sm">
                <div className="flex justify-between text-on-surface-variant">
                  <span>Subtotal</span>
                  <span>₹{order.subtotal}</span>
                </div>
                <div className="flex justify-between text-on-surface-variant">
                  <span>Delivery Charge</span>
                  <span>{order.deliveryFee === 0 ? 'FREE' : `₹${order.deliveryFee}`}</span>
                </div>
                <div className="flex justify-between text-on-surface font-bold text-body-lg border-t border-outline-variant/20 pt-2">
                  <span>Grand Total</span>
                  <span className="text-primary text-[18px]">₹{order.total}</span>
                </div>
              </div>

              <div className="mt-2 p-2.5 bg-surface-container-low rounded-lg text-[12px] font-body-sm text-on-surface-variant space-y-1">
                <div>
                  Payment Method:{' '}
                  <strong className="text-on-surface">
                    {order.paymentMethod === 'COD' ? 'Cash on Delivery (COD)' : 'Razorpay Online'}
                  </strong>
                </div>
                {order.paymentDetails?.razorpayPaymentId && (
                  <div className="font-mono text-[11px] truncate">
                    Txn ID: {order.paymentDetails.razorpayPaymentId}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-space-md bg-surface-container-low border-t border-outline-variant/20 flex justify-end print:hidden">
          <button
            onClick={onClose}
            className="px-space-lg py-2 rounded-lg bg-surface-container text-on-surface hover:bg-surface-container-high font-label-md text-label-md cursor-pointer"
          >
            Close Order View
          </button>
        </div>
      </div>

      {/* Cancel Confirmation Sub-modal */}
      {cancelModalOpen && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-md bg-surface-container-lowest rounded-xl shadow-2xl p-space-lg border border-outline-variant/30 animate-in fade-in">
            <h3 className="font-title-md text-title-md text-error font-bold flex items-center gap-2">
              <span className="material-symbols-outlined text-[20px]">warning</span>
              Cancel Order #{order.orderNumber}
            </h3>
            <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">
              Cancelling will restore product inventory and notify the customer.
            </p>
            <div className="mt-3">
              <label className="font-label-sm text-label-sm text-on-surface block mb-1">
                Cancellation Reason:
              </label>
              <textarea
                rows={2}
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Item unavailable / customer requested..."
                className="w-full bg-surface-container-low p-2 rounded-lg text-body-sm text-on-surface outline-none focus:ring-2 focus:ring-error"
              />
            </div>
            <div className="flex justify-end gap-2 mt-4">
              <button
                onClick={() => setCancelModalOpen(false)}
                className="px-3 py-1.5 rounded-lg text-on-surface hover:bg-surface-container font-label-md text-label-md cursor-pointer"
              >
                Keep Order
              </button>
              <button
                onClick={handleCancel}
                disabled={updating}
                className="px-4 py-1.5 rounded-lg bg-error text-on-error hover:bg-error/90 font-label-md text-label-md font-bold cursor-pointer disabled:opacity-50"
              >
                Confirm Cancellation
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
