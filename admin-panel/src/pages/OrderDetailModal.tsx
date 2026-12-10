import React, { useEffect, useState } from 'react';
import { apiGetOrderById, apiUpdateOrderStatus } from '../lib/api';

interface OrderDetailModalProps {
  order: any;
  onClose: () => void;
  onStatusUpdated: () => void;
}

// Fallback coordinate resolver for Jaipur delivery hubs
export function resolveOrderCoordinates(shippingAddress?: any): {
  lat: number;
  lng: number;
  isExact: boolean;
  precisionLabel: string;
} {
  if (shippingAddress?.latitude && shippingAddress?.longitude) {
    const lat = Number(shippingAddress.latitude);
    const lng = Number(shippingAddress.longitude);
    if (!isNaN(lat) && !isNaN(lng) && lat !== 0 && lng !== 0) {
      return {
        lat,
        lng,
        isExact: true,
        precisionLabel: `Exact Doorstep GPS (±${shippingAddress?.accuracy || 10}m)`,
      };
    }
  }

  const text = `${shippingAddress?.streetAddress || ''} ${shippingAddress?.landmark || ''} ${
    shippingAddress?.building || ''
  } ${shippingAddress?.locality || ''} ${shippingAddress?.pincode || ''}`.toLowerCase();

  if (
    text.includes('mahapura') ||
    text.includes('sez') ||
    text.includes('302026') ||
    text.includes('bhankrota') ||
    text.includes('lalya')
  ) {
    return {
      lat: 26.8528,
      lng: 75.6782,
      isExact: false,
      precisionLabel: 'Mahapura / SEZ Zone Pinned (302026)',
    };
  }
  if (text.includes('mansarovar') || text.includes('shipra') || text.includes('302020')) {
    return {
      lat: 26.855,
      lng: 75.76,
      isExact: false,
      precisionLabel: 'Mansarovar Hub Pinned (302020)',
    };
  }
  if (
    text.includes('vaishali') ||
    text.includes('chitrakoot') ||
    text.includes('amrapali') ||
    text.includes('302021')
  ) {
    return {
      lat: 26.902,
      lng: 75.743,
      isExact: false,
      precisionLabel: 'Vaishali Nagar Hub Pinned (302021)',
    };
  }
  if (text.includes('malviya') || text.includes('jawahar') || text.includes('gt') || text.includes('302017')) {
    return {
      lat: 26.845,
      lng: 75.815,
      isExact: false,
      precisionLabel: 'Malviya Nagar Hub Pinned (302017)',
    };
  }
  if (text.includes('sanganer') || text.includes('pratap') || text.includes('302033') || text.includes('302029')) {
    return {
      lat: 26.795,
      lng: 75.825,
      isExact: false,
      precisionLabel: 'Sanganer Hub Pinned (302033)',
    };
  }

  return {
    lat: 26.8528,
    lng: 75.6782,
    isExact: false,
    precisionLabel: 'Jaipur Delivery Zone (302026)',
  };
}

export const OrderDetailModal: React.FC<OrderDetailModalProps> = ({
  order,
  onClose,
  onStatusUpdated,
}) => {
  const [updating, setUpdating] = useState(false);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [copiedCoords, setCopiedCoords] = useState(false);
  const [paymentInfo, setPaymentInfo] = useState<any | null>(order?.paymentDetails || null);

  useEffect(() => {
    if (!order?._id) return;
    let active = true;
    apiGetOrderById(order._id)
      .then((res) => {
        if (active && res?.success && res.payment) {
          setPaymentInfo(res.payment);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [order?._id]);

  if (!order) return null;

  const getNextStatus = (current: string): { next: string; label: string; icon: string; buttonClass: string } | null => {
    switch (current) {
      case 'Pending':
        return {
          next: 'Confirmed',
          label: 'Confirm Order',
          icon: 'task_alt',
          buttonClass: 'bg-blue-600 hover:bg-blue-700 text-white shadow-xs',
        };
      case 'Confirmed':
        return {
          next: 'Preparing',
          label: 'Start Prep',
          icon: 'inventory_2',
          buttonClass: 'bg-purple-600 hover:bg-purple-700 text-white shadow-xs',
        };
      case 'Preparing':
        return {
          next: 'Out for Delivery',
          label: 'Dispatch Order',
          icon: 'local_shipping',
          buttonClass: 'bg-amber-600 hover:bg-amber-700 text-white shadow-xs',
        };
      case 'Out for Delivery':
        return {
          next: 'Delivered',
          label: 'Mark Delivered',
          icon: 'verified',
          buttonClass: 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs',
        };
      default:
        return null;
    }
  };

  const nextAction = getNextStatus(order.orderStatus);

  const handleAdvance = async () => {
    if (!nextAction) return;
    try {
      setUpdating(true);
      await apiUpdateOrderStatus(order._id, nextAction.next);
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
    Pending: 'bg-amber-100 text-amber-800 border border-amber-200',
    Confirmed: 'bg-blue-100 text-blue-800 border border-blue-200',
    Preparing: 'bg-purple-100 text-purple-800 border border-purple-200',
    'Out for Delivery': 'bg-orange-100 text-orange-800 border border-orange-200',
    Delivered: 'bg-secondary-container text-on-secondary-container border border-secondary/30',
    Cancelled: 'bg-error-container text-error border border-error/30',
  };

  // Resolve coordinates and navigation links
  const coordsInfo = resolveOrderCoordinates(order.shippingAddress);
  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${coordsInfo.lat},${coordsInfo.lng}`;
  const viewMapUrl = `https://www.google.com/maps/search/?api=1&query=${coordsInfo.lat},${coordsInfo.lng}`;

  const handleCopyCoords = () => {
    navigator.clipboard.writeText(`${coordsInfo.lat}, ${coordsInfo.lng}`);
    setCopiedCoords(true);
    setTimeout(() => setCopiedCoords(false), 2500);
  };

  // Customer phone & WhatsApp cleaning
  const rawPhone = order.shippingAddress?.phone || order.customer?.phone || '';
  const cleanPhone = rawPhone.replace(/\D/g, '');
  const recipientName = order.shippingAddress?.recipientName || order.customer?.name || 'Customer';
  const whatsappUrl = cleanPhone
    ? `https://wa.me/91${cleanPhone.length === 10 ? cleanPhone : cleanPhone.slice(-10)}?text=${encodeURIComponent(
        `Hi ${recipientName}, this is regarding your Bhomji Mart grocery order #${order.orderNumber}...`
      )}`
    : '';

  // Order Lifecycle Timeline Steps
  const STEPS = ['Pending', 'Confirmed', 'Preparing', 'Out for Delivery', 'Delivered'];
  const currentStepIdx = STEPS.indexOf(order.orderStatus);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-2 sm:p-4 overflow-y-auto print:p-0 print:bg-white animate-in fade-in duration-150">
      <div className="w-full max-w-5xl bg-surface-container-lowest rounded-3xl shadow-2xl overflow-hidden border border-outline-variant/30 flex flex-col my-auto max-h-[95vh] print:border-none print:shadow-none print:my-0 print:max-h-none">
        {/* Top Header Bar */}
        <div className="p-4 sm:p-5 bg-surface-container-low border-b border-outline-variant/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0 print:hidden">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-xl hover:bg-surface-container flex items-center justify-center text-on-surface-variant hover:text-on-surface transition cursor-pointer shrink-0"
              aria-label="Back to order list"
            >
              <span className="material-symbols-outlined text-[20px]">arrow_back</span>
            </button>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-lg text-on-surface font-black font-mono">
                  Order #{order.orderNumber}
                </h2>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                    statusColors[order.orderStatus] || 'bg-surface-container text-on-surface-variant'
                  }`}
                >
                  {order.orderStatus}
                </span>
              </div>
              <p className="text-[11px] text-on-surface-variant mt-0.5">
                Placed on {new Date(order.createdAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })} • Bhomji Mart Jaipur Hub
              </p>
            </div>
          </div>

          {/* Quick Action Deck */}
          <div className="flex items-center gap-2 flex-wrap self-end sm:self-auto">
            <button
              type="button"
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-surface-container hover:bg-surface-container-high text-on-surface text-xs font-bold transition cursor-pointer border border-outline-variant/30"
            >
              <span className="material-symbols-outlined text-[16px]">print</span>
              <span>Print Slip &amp; Invoice</span>
            </button>

            {order.orderStatus !== 'Delivered' && order.orderStatus !== 'Cancelled' && (
              <button
                type="button"
                onClick={() => setCancelModalOpen(true)}
                className="flex items-center gap-1 px-3 py-2 rounded-xl bg-error-container text-error hover:bg-error-container/80 transition font-bold text-xs cursor-pointer border border-error/20"
              >
                <span className="material-symbols-outlined text-[16px]">cancel</span>
                <span>Cancel</span>
              </button>
            )}

            {nextAction && (
              <button
                type="button"
                onClick={handleAdvance}
                disabled={updating}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition shadow-xs cursor-pointer disabled:opacity-60 disabled:cursor-wait active:scale-95 ${nextAction.buttonClass}`}
              >
                {updating ? (
                  <>
                    <span className="material-symbols-outlined text-[16px] animate-spin">progress_activity</span>
                    <span>Updating...</span>
                  </>
                ) : (
                  <>
                    <span className="material-symbols-outlined text-[16px]">{nextAction.icon}</span>
                    <span>{nextAction.label}</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        {/* Scrollable Modal Content */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-5 flex-1">
          {/* Order Lifecycle Progress Bar */}
          {order.orderStatus === 'Cancelled' ? (
            <div className="p-3 rounded-2xl bg-error-container/60 border border-error/30 flex items-center gap-2.5 text-xs text-error">
              <span className="material-symbols-outlined text-[20px]">cancel</span>
              <div>
                <strong className="font-bold">Order Cancelled:</strong>{' '}
                {order.cancelReason || 'Cancelled by store management'}
              </div>
            </div>
          ) : (
            <div className="bg-surface-container-low p-3.5 sm:p-4 rounded-2xl border border-outline-variant/20">
              <div className="flex items-center justify-between text-[11px] font-bold text-on-surface-variant mb-2">
                <span>Fulfillment Lifecycle</span>
                <span className="text-primary font-black">
                  Step {currentStepIdx >= 0 ? currentStepIdx + 1 : 1} of 5 ({order.orderStatus})
                </span>
              </div>
              <div className="grid grid-cols-5 gap-1 sm:gap-2">
                {STEPS.map((step, idx) => {
                  const isDone = currentStepIdx >= idx;
                  const isCurrent = currentStepIdx === idx;
                  return (
                    <div key={step} className="flex flex-col items-center text-center gap-1">
                      <div
                        className={`w-full h-1.5 rounded-full transition-all ${
                          isDone ? 'bg-primary' : 'bg-surface-container-high'
                        }`}
                      />
                      <span
                        className={`text-[10px] sm:text-[11px] truncate w-full ${
                          isCurrent
                            ? 'font-black text-primary'
                            : isDone
                            ? 'font-bold text-on-surface'
                            : 'text-outline'
                        }`}
                      >
                        {step}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Dual Columns: Left (Items & Invoice) + Right (Exact Location & Navigation Command) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* LEFT COLUMN: Items Picking List & Billing (6 COLS) */}
            <div className="lg:col-span-6 flex flex-col gap-4">
              {/* Cold-Chain Quality Badge */}
              <div className="bg-secondary-fixed/20 p-3.5 rounded-2xl flex items-center gap-3 border border-secondary/30">
                <div className="w-9 h-9 rounded-xl bg-secondary/10 text-secondary flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[22px]">ac_unit</span>
                </div>
                <div>
                  <div className="text-xs font-bold text-on-surface">Cold-Chain Protocol Bay #03 Active</div>
                  <div className="text-[11px] text-on-surface-variant">
                    Produce &amp; dairy packed in thermal insulated totes with live cold verification.
                  </div>
                </div>
              </div>

              {/* Ordered Items List */}
              <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 overflow-hidden shadow-2xs">
                <div className="p-3.5 bg-surface-container-low border-b border-outline-variant/20 flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-primary text-[18px]">shopping_basket</span>
                    <span className="text-xs font-black text-on-surface">
                      Ordered Items ({order.items?.length || 0})
                    </span>
                  </div>
                  <span className="text-[10px] font-bold bg-secondary-container text-on-secondary-container px-2 py-0.5 rounded-full">
                    Picking Verified
                  </span>
                </div>

                <div className="divide-y divide-outline-variant/10 max-h-72 overflow-y-auto">
                  {order.items?.map((item: any, idx: number) => (
                    <div key={idx} className="p-3 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-11 h-11 rounded-xl bg-surface-container overflow-hidden shrink-0 border border-outline-variant/20 flex items-center justify-center">
                          {item.image ? (
                            <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                          ) : (
                            <span className="material-symbols-outlined text-outline text-[18px]">
                              nutrition
                            </span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <span className="text-xs font-bold text-on-surface block truncate">
                            {item.name}
                          </span>
                          <span className="text-[11px] text-on-surface-variant">
                            {item.unit} • ₹{item.price} each
                          </span>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span className="text-[11px] text-on-surface-variant block">
                          Qty: <strong className="text-on-surface font-bold">{item.quantity}</strong>
                        </span>
                        <span className="text-xs font-black text-primary">
                          ₹{item.price * item.quantity}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Billing & Invoice Breakdown */}
              <div className="bg-surface-container-lowest p-4 rounded-2xl border border-outline-variant/20 shadow-2xs space-y-2.5">
                <div className="flex items-center justify-between border-b border-outline-variant/20 pb-2.5">
                  <div className="flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-primary text-[18px]">receipt_long</span>
                    <span className="text-xs font-black text-on-surface">Billing Breakdown</span>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                      order.paymentStatus === 'Paid'
                        ? 'bg-secondary-container text-on-secondary-container'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {order.paymentStatus}
                  </span>
                </div>

                <div className="space-y-1.5 text-xs text-on-surface-variant">
                  <div className="flex justify-between">
                    <span>Item Subtotal</span>
                    <span className="font-semibold text-on-surface">₹{order.subtotal}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Delivery Charge</span>
                    <span className="font-semibold text-secondary">
                      {order.deliveryFee === 0 ? 'FREE' : `₹${order.deliveryFee}`}
                    </span>
                  </div>
                  {order.discountAmount ? (
                    <div className="flex justify-between text-secondary">
                      <span>Discount Coupon ({order.couponCode || 'APPLIED'})</span>
                      <span className="font-semibold">-₹{order.discountAmount}</span>
                    </div>
                  ) : null}
                  <div className="flex justify-between text-on-surface font-extrabold text-sm border-t border-outline-variant/20 pt-2">
                    <span>Grand Total</span>
                    <span className="text-primary text-base font-black">₹{order.total}</span>
                  </div>
                </div>

                <div className="p-3 bg-surface-container-low rounded-xl text-[11px] text-on-surface-variant space-y-1">
                  <div className="flex items-center justify-between">
                    <span>Payment Mode:</span>
                    <strong className="text-on-surface uppercase">
                      {order.paymentMethod === 'COD' ? 'Cash on Delivery (COD)' : 'Razorpay Online'}
                      {paymentInfo?.method ? ` (${paymentInfo.method})` : ''}
                    </strong>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Gateway Status:</span>
                    <strong className="text-on-surface uppercase">
                      {paymentInfo?.status || order.paymentStatus}
                    </strong>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Currency &amp; Amount:</span>
                    <strong className="text-on-surface">
                      {paymentInfo?.currency || 'INR'} ₹{paymentInfo?.amount ?? order.total}
                    </strong>
                  </div>
                  {paymentInfo?.razorpayOrderId && (
                    <div className="font-mono text-[10px] truncate">
                      RZP Order: {paymentInfo.razorpayOrderId}
                    </div>
                  )}
                  {paymentInfo?.razorpayPaymentId && (
                    <div className="font-mono text-[10px] truncate">
                      RZP Payment: {paymentInfo.razorpayPaymentId}
                    </div>
                  )}
                  {paymentInfo?.paidAt && (
                    <div className="text-[10px]">
                      Paid At:{' '}
                      {new Date(paymentInfo.paidAt).toLocaleString([], {
                        dateStyle: 'short',
                        timeStyle: 'short',
                      })}
                    </div>
                  )}
                  {paymentInfo?.refundStatus && paymentInfo.refundStatus !== 'none' && (
                    <div className="text-[10px] font-bold text-purple-700 uppercase">
                      Refund Status: {paymentInfo.refundStatus}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN: Exact Location, Map & Navigation Command (6 COLS) */}
            <div className="lg:col-span-6 flex flex-col gap-4">
              {/* Customer Contact Card */}
              <div className="bg-surface-container-lowest p-4 rounded-2xl border border-outline-variant/20 shadow-2xs space-y-3">
                <div className="flex items-center justify-between border-b border-outline-variant/20 pb-2">
                  <div className="flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-primary text-[18px]">person</span>
                    <span className="text-xs font-black text-on-surface">Customer Contact</span>
                  </div>
                  {order.customer?.email && (
                    <span className="text-[10px] text-on-surface-variant font-mono truncate max-w-[140px]">
                      {order.customer.email}
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div>
                    <h4 className="text-sm font-black text-on-surface">{recipientName}</h4>
                    <p className="text-xs text-on-surface-variant font-semibold flex items-center gap-1 mt-0.5">
                      <span className="material-symbols-outlined text-[14px] text-primary">phone</span>
                      <span>+91 {cleanPhone || rawPhone}</span>
                    </p>
                  </div>

                  {/* One-click contact action buttons */}
                  <div className="flex items-center gap-1.5">
                    {cleanPhone && (
                      <a
                        href={`tel:${cleanPhone}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-primary/10 hover:bg-primary/20 text-primary text-xs font-bold transition cursor-pointer"
                        title="Call Customer"
                      >
                        <span className="material-symbols-outlined text-[15px]">call</span>
                        <span>Call</span>
                      </a>
                    )}
                    {whatsappUrl && (
                      <a
                        href={whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-800 text-xs font-bold transition cursor-pointer"
                        title="Chat on WhatsApp"
                      >
                        <span className="material-symbols-outlined text-[15px]">chat</span>
                        <span>WhatsApp</span>
                      </a>
                    )}
                  </div>
                </div>
              </div>

              {/* Exact Delivery Location & Turn-by-Turn Navigation Card */}
              <div className="bg-surface-container-lowest p-4 rounded-2xl border border-outline-variant/20 shadow-2xs space-y-3.5">
                <div className="flex items-center justify-between border-b border-outline-variant/20 pb-2">
                  <div className="flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-secondary text-[20px]">explore</span>
                    <span className="text-xs font-black text-on-surface">Exact Delivery Location</span>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      coordsInfo.isExact
                        ? 'bg-secondary-container text-on-secondary-container'
                        : 'bg-primary/10 text-primary'
                    }`}
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
                    <span>{coordsInfo.precisionLabel}</span>
                  </span>
                </div>

                {/* Embedded Live Google Map with Exact Pin */}
                <div className="relative w-full h-48 rounded-2xl overflow-hidden border border-outline-variant/30 shadow-inner bg-surface-container">
                  <iframe
                    title="Customer Delivery Location Map"
                    width="100%"
                    height="100%"
                    loading="lazy"
                    className="border-0"
                    src={`https://maps.google.com/maps?q=${coordsInfo.lat},${coordsInfo.lng}&t=m&z=16&output=embed&iwloc=near`}
                  />

                  {/* Floating Coordinates Bar on top of map */}
                  <div className="absolute top-2 left-2 right-2 flex items-center justify-between gap-1 pointer-events-none">
                    <div className="bg-surface-container-lowest/95 backdrop-blur-md px-2.5 py-1 rounded-xl shadow-md border border-outline-variant/20 text-[10px] font-mono font-bold text-on-surface flex items-center gap-1 pointer-events-auto">
                      <span className="material-symbols-outlined text-[12px] text-primary">pin_drop</span>
                      <span>
                        {coordsInfo.lat.toFixed(5)}, {coordsInfo.lng.toFixed(5)}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={handleCopyCoords}
                      className="bg-surface-container-lowest/95 backdrop-blur-md px-2.5 py-1 rounded-xl shadow-md border border-outline-variant/20 text-[10px] font-bold text-primary hover:bg-primary hover:text-white transition cursor-pointer pointer-events-auto flex items-center gap-1"
                      title="Copy exact GPS coordinates"
                    >
                      <span className="material-symbols-outlined text-[12px]">
                        {copiedCoords ? 'done' : 'content_copy'}
                      </span>
                      <span>{copiedCoords ? 'Copied!' : 'Copy'}</span>
                    </button>
                  </div>
                </div>

                {/* Primary Navigation & Direction Action Buttons */}
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <a
                    href={directionsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-primary text-on-primary text-xs font-bold hover:bg-primary-container transition shadow-xs cursor-pointer active:scale-95"
                  >
                    <span className="material-symbols-outlined text-[18px]">directions</span>
                    <span>Get Directions</span>
                  </a>

                  <a
                    href={viewMapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-surface-container-low hover:bg-surface-container text-on-surface text-xs font-bold transition border border-outline-variant/30 cursor-pointer active:scale-95"
                  >
                    <span className="material-symbols-outlined text-[18px]">map</span>
                    <span>Google Maps</span>
                  </a>
                </div>

                {/* Structured Address Breakdown */}
                <div className="bg-surface-container-low/70 p-3.5 rounded-2xl border border-outline-variant/20 space-y-2 text-xs">
                  <div className="flex items-start gap-2">
                    <span className="material-symbols-outlined text-outline text-[16px] shrink-0 mt-0.5">
                      home_pin
                    </span>
                    <div className="space-y-1 min-w-0">
                      {order.shippingAddress?.houseNo && (
                        <p className="font-bold text-on-surface">
                          Flat / House: <span className="font-black text-primary">{order.shippingAddress.houseNo}</span>
                        </p>
                      )}
                      {order.shippingAddress?.building && (
                        <p className="font-bold text-on-surface">
                          Society / Building: <span>{order.shippingAddress.building}</span>
                        </p>
                      )}
                      <p className="text-on-surface leading-relaxed">
                        {order.shippingAddress?.streetAddress || 'Address on file'}
                      </p>
                      {order.shippingAddress?.landmark && (
                        <p className="text-[11px] text-amber-800 font-semibold flex items-center gap-1">
                          <span className="material-symbols-outlined text-[13px]">flag</span>
                          <span>Landmark: {order.shippingAddress.landmark}</span>
                        </p>
                      )}
                      <p className="text-[11px] text-on-surface-variant font-medium">
                        {order.shippingAddress?.city || 'Jaipur'}, {order.shippingAddress?.state || 'Rajasthan'} •{' '}
                        <strong className="text-on-surface font-black">{order.shippingAddress?.pincode}</strong>
                      </p>
                    </div>
                  </div>
                </div>

                {/* Delivery & Gate Instructions */}
                {(order.shippingAddress?.deliveryInstructions || order.notes) && (
                  <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-900 flex items-start gap-2">
                    <span className="material-symbols-outlined text-amber-700 text-[18px] shrink-0 mt-0.5">
                      speaker_notes
                    </span>
                    <div>
                      <span className="font-extrabold uppercase text-[10px] tracking-wider text-amber-800 block">
                        Rider Delivery Instructions:
                      </span>
                      <p className="mt-0.5 leading-relaxed font-semibold">
                        {order.shippingAddress?.deliveryInstructions || order.notes}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Modal Bottom Footer */}
        <div className="p-4 bg-surface-container-low border-t border-outline-variant/20 flex items-center justify-between print:hidden shrink-0">
          <div className="text-[11px] text-on-surface-variant font-medium">
            Order ID: <code className="font-mono text-primary font-bold">{order._id}</code>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-surface-container text-on-surface hover:bg-surface-container-high text-xs font-bold transition cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>

      {/* Cancel Confirmation Sub-modal */}
      {cancelModalOpen && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-md bg-surface-container-lowest rounded-3xl shadow-2xl p-6 border border-outline-variant/30 animate-in fade-in space-y-3">
            <h3 className="text-sm font-bold text-error flex items-center gap-2">
              <span className="material-symbols-outlined text-[20px]">warning</span>
              Cancel Order #{order.orderNumber}
            </h3>
            <p className="text-xs text-on-surface-variant">
              Cancelling will restore product inventory and notify the customer.
            </p>
            <div className="space-y-1">
              <label className="text-xs text-on-surface font-bold block">
                Cancellation Reason:
              </label>
              <textarea
                rows={2}
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Item unavailable / customer requested..."
                className="w-full bg-surface-container-low p-2.5 rounded-xl text-xs text-on-surface outline-none focus:ring-2 focus:ring-error border border-outline-variant/20"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCancelModalOpen(false)}
                className="px-4 py-2 rounded-xl text-on-surface hover:bg-surface-container text-xs font-bold transition cursor-pointer"
              >
                Keep Order
              </button>
              <button
                type="button"
                onClick={handleCancel}
                disabled={updating}
                className="px-4 py-2 rounded-xl bg-error text-on-error hover:bg-error/90 text-xs font-bold transition cursor-pointer disabled:opacity-50"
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
