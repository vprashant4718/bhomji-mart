'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useSearchParams, useRouter } from 'next/navigation';
import { api } from '../../../lib/api';
import { loadRazorpayScript } from '../../../lib/razorpay';
import { Order } from '../../../lib/types';
import { useToast } from '../../../context/ToastContext';
import { useCart } from '../../../context/CartContext';
import { useAuth } from '../../../context/AuthContext';

const ORDER_STEPS = [
  { key: 'Pending', label: 'Order Placed', desc: 'Payment Confirmed', icon: 'check' },
  { key: 'Confirmed', label: 'Order Confirmed', desc: 'Hub Accepted', icon: 'check' },
  { key: 'Preparing', label: 'Preparing', desc: 'Packing at Hub', icon: 'shopping_basket' },
  { key: 'Out for Delivery', label: 'Out for Delivery', desc: 'On the way', icon: 'electric_moped' },
  { key: 'Delivered', label: 'Delivered', desc: 'Handed over', icon: 'home' },
];

function OrderTrackingContent() {
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();

  // Extract ID from query string (?id=...) first (for static export /orders/tracking?id=...), or fallback to route param
  const rawParamId = params?.id as string;
  const pathId = typeof window !== 'undefined' ? window.location.pathname.split('/').filter(Boolean).pop() : '';
  const id =
    searchParams.get('id') ||
    (rawParamId && rawParamId !== 'tracking' && rawParamId !== 'latest' ? rawParamId : '') ||
    (pathId && pathId !== 'tracking' && pathId !== 'latest' ? pathId : '');
  const isJustPlaced = searchParams.get('success') === 'true';

  const { user, isLoading: isAuthLoading } = useAuth();
  const [order, setOrder] = useState<Order | null>(null);
  const [payment, setPayment] = useState<any | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRetryingPayment, setIsRetryingPayment] = useState(false);
  const [isCheckingPayment, setIsCheckingPayment] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copyFeedback, setCopyFeedback] = useState(false);

  const { showToast } = useToast();
  const { addToCart } = useCart();

  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('Change of delivery plans');
  const [isCancelling, setIsCancelling] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);

  const handleReorderAll = () => {
    if (!order) return;
    for (const item of order.items) {
      addToCart({
        _id: item.product,
        name: item.name,
        slug: item.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        category: { _id: '', name: 'General', slug: 'general' },
        images: item.image ? [item.image] : [],
        mrp: item.price,
        sellingPrice: item.price,
        unit: item.unit,
        stockQuantity: 99,
        isActive: true,
        isPopular: false,
        createdAt: new Date().toISOString(),
      });
    }
    showToast(`${order.items.length} items added to your cart!`, 'success');
  };

  const handleCancelOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order) return;
    setIsCancelling(true);
    setCancelError(null);
    try {
      const res = await api.cancelOrder(order._id, cancelReason);
      if (res.success && res.order) {
        setOrder(res.order);
        showToast('Order cancelled successfully', 'info');
        setIsCancelModalOpen(false);
      }
    } catch (err: any) {
      setCancelError(err.message || 'Failed to cancel order');
    } finally {
      setIsCancelling(false);
    }
  };

  useEffect(() => {
    if (!isAuthLoading && !user) {
      router.replace(`/login?redirect=${encodeURIComponent(`/orders/tracking?id=${id}`)}`);
      return;
    }

    async function loadOrder() {
      if (!id || !user) return;
      setIsLoading(true);
      try {
        const res = await api.getOrderById(id);
        if (res.success && res.order) {
          setOrder(res.order);
          setPayment(res.payment || null);
        } else {
          setError('Order not found');
        }
      } catch (err: any) {
        setError(err.message || 'Failed to fetch order details');
      } finally {
        setIsLoading(false);
      }
    }

    if (user) {
      loadOrder();
    }
  }, [id, user, isAuthLoading, router]);

  const handleRetryPayment = async () => {
    if (!order) return;
    setIsRetryingPayment(true);
    try {
      const sdkLoaded = await loadRazorpayScript();
      if (!sdkLoaded || typeof window === 'undefined' || !(window as any).Razorpay) {
        throw new Error('Unable to load Razorpay Checkout SDK.');
      }

      const res = await api.createRazorpayOrder(order._id);
      if (res.alreadyPaid) {
        setOrder(res.order);
        showToast('Payment was already completed and confirmed!', 'success');
        return;
      }
      if (!res.success || !res.razorpay) {
        throw new Error(res.message || 'Unable to initialize Razorpay payment.');
      }

      const rzp = new (window as any).Razorpay({
        key: res.razorpay.keyId,
        amount: res.razorpay.amount,
        currency: res.razorpay.currency || 'INR',
        name: 'Bhomji Mart',
        description: `Order #${order.orderNumber}`,
        order_id: res.razorpay.orderId,
        prefill: {
          name: user?.name,
          email: user?.email,
          contact: user?.phone,
        },
        theme: { color: '#003b1b' },
        handler: async (response: any) => {
          try {
            const verifyRes = await api.verifyRazorpayPayment({
              orderId: order._id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            if (verifyRes.success && verifyRes.order) {
              setOrder(verifyRes.order);
              if (verifyRes.payment) setPayment(verifyRes.payment);
              showToast('Payment verified and order confirmed!', 'success');
            }
          } catch (err: any) {
            showToast(err.message || 'Payment verification failed', 'error');
          } finally {
            setIsRetryingPayment(false);
          }
        },
        modal: {
          ondismiss: () => {
            setIsRetryingPayment(false);
            showToast('Payment window closed.', 'info');
          },
        },
      });

      rzp.on('payment.failed', async (failResp: any) => {
        setIsRetryingPayment(false);
        const reason = failResp?.error?.description || 'Payment failed at gateway';
        showToast(`Payment failed: ${reason}`, 'error');
        await api
          .markPaymentFailed({
            orderId: order._id,
            razorpayPaymentId: failResp?.error?.metadata?.payment_id,
            reason,
          })
          .catch(() => {});
      });

      rzp.open();
    } catch (err: any) {
      setIsRetryingPayment(false);
      showToast(err.message || 'Failed to launch Razorpay Checkout', 'error');
    }
  };

  const handleCheckPaymentStatus = async () => {
    if (!order) return;
    setIsCheckingPayment(true);
    try {
      const res = await api.reconcilePaymentStatus(order._id);
      if (res.success) {
        if (res.order) setOrder((prev) => (prev ? { ...prev, ...res.order } : prev));
        if (res.payment) setPayment(res.payment);
        if (res.order?.paymentStatus === 'Paid') {
          showToast('Payment verified and order confirmed!', 'success');
        } else {
          showToast(`Payment status: ${res.payment?.status || 'pending'}`, 'info');
        }
      }
    } catch (err: any) {
      showToast(err.message || 'Could not check payment status', 'error');
    } finally {
      setIsCheckingPayment(false);
    }
  };

  if (isLoading) {
    return (
      <div className="py-28 flex flex-col items-center justify-center text-on-surface-variant">
        <span className="material-symbols-outlined text-[36px] text-primary animate-spin mb-2">
          progress_activity
        </span>
        <p className="font-label-md text-label-md">Loading order tracking...</p>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="w-full max-w-md mx-auto px-4 py-28 text-center">
        <div className="p-8 bg-surface-container-lowest rounded-3xl border border-surface-container shadow-xs">
          <span className="material-symbols-outlined text-[48px] text-error mx-auto mb-2">
            search_off
          </span>
          <h2 className="font-headline-sm text-headline-sm text-on-surface font-bold mb-2">
            Order Not Found
          </h2>
          <p className="font-body-md text-body-md text-on-surface-variant mb-6">
            {error || 'Could not locate this order.'}
          </p>
          <Link
            href="/orders"
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-primary text-on-primary font-label-md text-label-md hover:bg-primary-container transition shadow-sm font-bold"
          >
            <span>View All Orders</span>
            <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
          </Link>
        </div>
      </div>
    );
  }

  const isCancelled = order.orderStatus === 'Cancelled';
  let currentStepIndex = ORDER_STEPS.findIndex((s) => s.key === order.orderStatus);
  if (currentStepIndex === -1 && !isCancelled) currentStepIndex = 0;

  const dateStr = new Date(order.createdAt).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const handleCopy = () => {
    navigator.clipboard.writeText(order.orderNumber);
    setCopyFeedback(true);
    setTimeout(() => setCopyFeedback(false), 1500);
  };

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-8 py-space-sm space-y-space-md">
      {/* Top Navigation & Breadcrumb */}
      <div className="py-space-xs flex flex-wrap items-center justify-between gap-space-sm text-on-surface-variant">
        <nav className="flex items-center gap-space-xs font-label-md text-label-md">
          <Link href="/" className="hover:text-primary transition-colors flex items-center gap-1">
            <span className="material-symbols-outlined text-[16px]">storefront</span>
            Shop
          </Link>
          <span className="text-outline-variant text-[14px]">/</span>
          <Link href="/orders" className="hover:text-primary transition-colors">
            My Orders
          </Link>
          <span className="text-outline-variant text-[14px]">/</span>
          <span className="text-primary font-bold">Track #{order.orderNumber}</span>
        </nav>

        <div className="flex items-center gap-space-xs">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-container-high text-primary font-label-md text-label-md font-semibold">
            <span className="w-2 h-2 rounded-full bg-secondary" />
            Live Fulfillment Updates
          </span>
        </div>
      </div>

      {/* Success Banner if Just Placed */}
      {isJustPlaced && (
        <div className="bg-primary text-on-primary p-6 rounded-2xl shadow-md flex flex-col sm:flex-row items-center justify-between gap-4 animate-in fade-in">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-secondary-container text-on-secondary-container flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[28px]">check_circle</span>
            </div>
            <div>
              <h2 className="font-headline-sm text-headline-sm font-bold">Order Placed Successfully!</h2>
              <p className="font-body-sm text-body-sm text-on-primary-container mt-0.5">
                Thank you for ordering with Grocery Mart. We are packing your farm-fresh groceries.
              </p>
            </div>
          </div>
          <span className="px-4 py-2 rounded-xl bg-surface-container-lowest text-primary font-bold font-label-md text-label-md shrink-0 shadow-xs">
            #{order.orderNumber}
          </span>
        </div>
      )}

      {/* Order Header Hero Card */}
      <section className="bg-surface-container-lowest rounded-2xl shadow-xs border border-surface-container p-space-md sm:p-space-lg">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-space-md">
          <div className="space-y-space-xs">
            <div className="flex flex-wrap items-center gap-space-sm">
              <h1 className="font-headline-lg text-headline-lg text-primary tracking-tight font-bold">
                Order #{order.orderNumber}
              </h1>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface-variant transition-colors font-label-sm text-label-sm"
              >
                <span className="material-symbols-outlined text-[15px]">content_copy</span>
                <span>{copyFeedback ? 'Copied!' : 'Copy ID'}</span>
              </button>
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-secondary-fixed text-on-secondary-fixed font-label-sm text-label-sm font-bold uppercase tracking-wider">
                <span className="material-symbols-outlined text-[14px]">bolt</span>
                Express Doorstep Delivery
              </span>
            </div>
            <p className="font-body-md text-body-md text-on-surface-variant">
              Placed on <span className="text-on-surface font-medium">{dateStr}</span> • Fulfilled by{' '}
              <span className="text-on-surface font-medium">Local Cold-Chain Hub #04</span>
            </p>
          </div>

          {/* Estimated Arrival Callout Widget */}
          <div className="bg-surface-container-low rounded-xl p-space-md flex items-center gap-space-md lg:max-w-md w-full sm:w-auto border border-surface-container">
            <div className="w-12 h-12 rounded-xl bg-primary flex items-center justify-center text-on-primary shrink-0 shadow-xs">
              <span className="material-symbols-outlined text-[26px]">schedule</span>
            </div>
            <div className="flex flex-col min-w-0">
              <span className="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant font-semibold">
                Estimated Delivery
              </span>
              <div className="font-title-md text-title-md font-bold text-primary truncate">
                {order.orderStatus === 'Delivered' ? 'Delivered' : 'Today, within 45 mins'}
              </div>
              <span className="font-label-sm text-label-sm text-secondary font-bold flex items-center gap-1">
                <span className="material-symbols-outlined text-[14px]">timelapse</span>
                {order.orderStatus === 'Delivered' ? 'Completed' : 'Live dispatch active'}
              </span>
            </div>
          </div>
        </div>

        {/* Current Status Highlight Banner */}
        <div className="mt-space-md p-space-md rounded-xl bg-primary text-on-primary shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-space-md">
          <div className="flex items-start md:items-center gap-space-sm">
            <div className="relative flex items-center justify-center shrink-0 w-10 h-10 rounded-full bg-secondary text-on-secondary">
              <span className="material-symbols-outlined text-[22px]">
                {isCancelled ? 'cancel' : 'inventory_2'}
              </span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-headline-sm text-headline-sm font-bold text-on-primary">
                  {isCancelled ? 'Order Cancelled' : `Status: ${order.orderStatus}`}
                </span>
                {!isCancelled && (
                  <span className="hidden sm:inline-block px-2.5 py-0.5 rounded-full bg-primary-container text-on-primary-container font-label-sm text-label-sm font-bold">
                    Step {currentStepIndex + 1} of 5
                  </span>
                )}
              </div>
              <p className="font-body-md text-body-md text-on-primary-container mt-0.5">
                {isCancelled
                  ? order.cancelReason || 'This order was cancelled.'
                  : 'Fulfillment Hub is ensuring strict temperature-controlled packing in plastic-free crates.'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 self-start md:self-auto shrink-0 bg-primary-container px-3 py-1.5 rounded-lg text-on-primary-container font-label-md text-label-md">
            <span className="material-symbols-outlined text-[18px]">severe_cold</span>
            <span>Chilled safety active</span>
          </div>
        </div>
      </section>

      {/* Milestone Progress Timeline */}
      {!isCancelled && (
        <section className="bg-surface-container-lowest rounded-2xl shadow-xs border border-surface-container p-space-md sm:p-space-lg">
          <div className="flex items-center justify-between mb-space-lg">
            <div>
              <h2 className="font-title-md text-title-md font-bold text-on-surface">Milestone Progress</h2>
              <p className="font-body-sm text-body-sm text-on-surface-variant">
                Live store fulfillment and delivery checkpoints
              </p>
            </div>
            <span className="font-label-sm text-label-sm text-secondary font-bold uppercase tracking-wider bg-surface-container px-3 py-1 rounded-full">
              Standard Checkpoint Mode
            </span>
          </div>

          <div className="relative">
            {/* Connecting Track Line */}
            <div className="hidden md:block absolute top-6 left-12 right-12 h-1 bg-surface-container z-0">
              <div
                className="h-full bg-secondary transition-all duration-700"
                style={{
                  width: `${(currentStepIndex / (ORDER_STEPS.length - 1)) * 100}%`,
                }}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-5 gap-space-md relative z-10">
              {ORDER_STEPS.map((step, idx) => {
                const isPassed = idx < currentStepIndex;
                const isCurrent = idx === currentStepIndex;

                return (
                  <div
                    key={step.key}
                    className={`flex md:flex-col items-start md:items-center gap-space-sm md:text-center p-2 rounded-xl transition-all ${
                      isCurrent ? 'bg-surface-container-low shadow-xs' : ''
                    }`}
                  >
                    <div
                      className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 shadow-xs transition-transform ${
                        isPassed
                          ? 'bg-secondary text-on-secondary'
                          : isCurrent
                          ? 'bg-primary text-on-primary ring-4 ring-primary-fixed'
                          : 'bg-surface-container text-outline'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[24px]">{step.icon}</span>
                    </div>
                    <div className="flex-1 md:w-full">
                      <span
                        className={`font-label-lg text-label-lg font-bold block ${
                          isPassed || isCurrent ? 'text-on-surface' : 'text-outline'
                        }`}
                      >
                        {step.label}
                      </span>
                      <span className="font-body-sm text-body-sm text-on-surface-variant block mt-0.5">
                        {step.desc}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Two Column Layout: Items & Delivery Details */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-lg items-start">
        {/* Left Column: Items in Order */}
        <div className="lg:col-span-8 bg-surface-container-lowest rounded-2xl shadow-xs border border-surface-container p-space-md sm:p-space-lg divide-y divide-surface-container-low">
          <h3 className="font-headline-sm text-headline-sm text-on-surface font-bold pb-3">
            Items in this Order ({order.items.length})
          </h3>

          {order.items.map((item, idx) => (
            <div key={idx} className="py-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-xl bg-surface-container-low p-1 overflow-hidden shrink-0 flex items-center justify-center border border-surface-container">
                  <img
                    src={
                      item.image ||
                      'https://images.unsplash.com/photo-1542838132-92c53300491e?w=200'
                    }
                    alt={item.name}
                    className="w-full h-full object-contain"
                  />
                </div>
                <div>
                  <h4 className="font-title-md text-title-md text-on-surface font-semibold">
                    {item.name}
                  </h4>
                  <p className="font-body-sm text-body-sm text-on-surface-variant">
                    {item.unit} • Qty: {item.quantity}
                  </p>
                </div>
              </div>
              <span className="font-price-display text-price-display text-primary font-bold">
                ₹{item.price * item.quantity}
              </span>
            </div>
          ))}
        </div>

        {/* Right Column: Address & Bill Summary */}
        <div className="lg:col-span-4 space-y-space-md">
          {/* Shipping Address Card */}
          <div className="bg-surface-container-lowest rounded-2xl shadow-xs border border-surface-container p-space-md">
            <div className="flex items-center gap-2 mb-2 text-primary font-bold">
              <span className="material-symbols-outlined text-[20px]">location_on</span>
              <h4 className="font-title-md text-title-md text-on-surface">Delivery Address</h4>
            </div>
            <p className="font-label-md text-label-md font-bold text-on-surface">
              {order.shippingAddress?.recipientName}
            </p>
            <p className="font-body-sm text-body-sm text-on-surface-variant">
              {order.shippingAddress?.phone}
            </p>
            <p className="font-body-sm text-body-sm text-on-surface mt-1">
              {order.shippingAddress?.streetAddress}, {order.shippingAddress?.city},{' '}
              {order.shippingAddress?.state} - {order.shippingAddress?.pincode}
            </p>
            {order.shippingAddress?.landmark && (
              <p className="font-label-sm text-label-sm text-on-surface-variant mt-1">
                Landmark: {order.shippingAddress.landmark}
              </p>
            )}
          </div>

          {/* Payment & Bill Breakdown Card */}
          <div className="bg-surface-container-lowest rounded-2xl shadow-xs border border-surface-container p-space-md space-y-3">
            <h4 className="font-title-md text-title-md text-on-surface font-bold border-b border-surface-container-low pb-2">
              Payment Summary
            </h4>

            <div className="space-y-2 font-body-md text-body-md text-on-surface-variant">
              <div className="flex justify-between">
                <span>Items Subtotal</span>
                <span className="text-on-surface font-semibold">₹{order.subtotal}</span>
              </div>
              <div className="flex justify-between">
                <span>Delivery Fee</span>
                <span className="text-secondary font-bold">
                  {order.deliveryFee === 0 ? 'FREE' : `₹${order.deliveryFee}`}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-surface-container-low font-headline-sm text-headline-sm text-primary font-bold">
                <span>Total Paid</span>
                <span>₹{order.total}</span>
              </div>
            </div>

            <div className="bg-surface-container-low p-2.5 rounded-xl text-body-sm font-body-sm flex items-center justify-between border border-surface-container">
              <span>Payment Mode:</span>
              <strong className="text-primary uppercase">
                {order.paymentMethod}
                {payment?.method ? ` (${payment.method})` : ''}
              </strong>
            </div>

            <div className="bg-surface-container-low p-2.5 rounded-xl text-body-sm font-body-sm flex items-center justify-between border border-surface-container">
              <span>Payment Status:</span>
              <strong
                className={`uppercase ${
                  order.paymentStatus === 'Paid'
                    ? 'text-secondary'
                    : order.paymentStatus === 'Failed'
                    ? 'text-error'
                    : 'text-amber-700'
                }`}
              >
                {order.paymentStatus}
              </strong>
            </div>

            {payment?.razorpayPaymentId && (
              <div className="text-[11px] text-on-surface-variant font-mono truncate">
                Txn ID: {payment.razorpayPaymentId}
              </div>
            )}

            {order.paymentMethod === 'ONLINE' &&
              order.paymentStatus !== 'Paid' &&
              order.orderStatus !== 'Cancelled' && (
                <div className="space-y-2 pt-1">
                  <button
                    type="button"
                    disabled={isRetryingPayment}
                    onClick={handleRetryPayment}
                    className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-primary text-on-primary hover:bg-primary-container text-xs font-bold shadow-2xs transition-all cursor-pointer disabled:opacity-50"
                  >
                    <span className="material-symbols-outlined text-[17px]">credit_card</span>
                    <span>
                      {isRetryingPayment ? 'Opening Razorpay...' : 'Complete / Retry Payment'}
                    </span>
                  </button>
                  <button
                    type="button"
                    disabled={isCheckingPayment}
                    onClick={handleCheckPaymentStatus}
                    className="w-full flex items-center justify-center gap-2 py-2 px-4 rounded-xl border border-primary/30 text-primary hover:bg-surface-container text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <span className="material-symbols-outlined text-[16px]">sync</span>
                    <span>{isCheckingPayment ? 'Checking...' : 'Check Payment Status'}</span>
                  </button>
                </div>
              )}
          </div>

          {/* Quick Actions Card */}
          <div className="bg-surface-container-lowest rounded-2xl shadow-xs border border-surface-container p-space-md space-y-3">
            <h4 className="font-title-md text-title-md text-on-surface font-bold border-b border-surface-container-low pb-2">
              Order Actions
            </h4>

            {order.orderStatus === 'Cancelled' && (
              <div className="p-3 rounded-xl bg-error-container/20 border border-error/30 text-error text-xs">
                <span className="font-bold block">Order Cancelled</span>
                <span className="text-[11px] mt-0.5 block">
                  Reason: {order.cancelReason || 'Cancelled upon request'}
                </span>
              </div>
            )}

            <button
              type="button"
              onClick={handleReorderAll}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-primary text-on-primary hover:bg-primary-container text-xs font-bold shadow-2xs transition-all cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">repeat</span>
              <span>Reorder All Items</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-surface-container hover:bg-surface-container text-on-surface text-xs font-semibold transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">receipt</span>
              <span>Print Tax Invoice</span>
            </button>

            {['Pending', 'Confirmed'].includes(order.orderStatus) && (
              <button
                type="button"
                onClick={() => {
                  setCancelError(null);
                  setIsCancelModalOpen(true);
                }}
                className="w-full flex items-center justify-center gap-2 py-2 px-4 rounded-xl border border-error/30 text-error hover:bg-error-container/30 text-xs font-bold transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">cancel</span>
                <span>Cancel Order</span>
              </button>
            )}

            <Link
              href="/help"
              className="w-full flex items-center justify-center gap-2 py-2 px-4 rounded-xl text-on-surface-variant hover:text-primary text-xs font-medium transition-colors"
            >
              <span className="material-symbols-outlined text-[16px]">support_agent</span>
              <span>Need help with this order?</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Cancellation Confirmation Modal */}
      {isCancelModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in"
          onClick={(e) => {
            if (e.target === e.currentTarget && !isCancelling) setIsCancelModalOpen(false);
          }}
        >
          <div className="relative w-full max-w-md bg-surface-container-lowest rounded-3xl shadow-2xl border border-surface-container p-6 sm:p-7">
            <div className="w-12 h-12 rounded-2xl bg-error-container/40 text-error flex items-center justify-center mb-4">
              <span className="material-symbols-outlined text-[26px]">cancel</span>
            </div>

            <h3 className="font-headline-sm text-lg font-bold text-on-surface">
              Cancel Order #{order.orderNumber}?
            </h3>
            <p className="text-xs text-on-surface-variant mt-1.5 leading-relaxed">
              Your grocery items will be returned to store stock. If you paid online via UPI/Card, the refund will be processed back to your original source account.
            </p>

            {cancelError && (
              <div className="mt-4 p-3 rounded-2xl bg-error-container/20 border border-error/30 text-error text-xs flex items-center gap-2">
                <span className="material-symbols-outlined text-[16px] shrink-0">error</span>
                <span>{cancelError}</span>
              </div>
            )}

            <form onSubmit={handleCancelOrder} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-on-surface mb-1.5">
                  Reason for cancellation
                </label>
                <select
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface text-on-surface text-xs sm:text-sm border border-surface-container focus:ring-2 focus:ring-primary focus:bg-surface-container-lowest outline-none"
                >
                  <option value="Change of delivery plans">Change of delivery plans</option>
                  <option value="Ordered by mistake">Ordered by mistake</option>
                  <option value="Forgot to add required items">Forgot to add required items</option>
                  <option value="Selected wrong delivery address">Selected wrong delivery address</option>
                  <option value="Other reason">Other reason</option>
                </select>
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  disabled={isCancelling}
                  onClick={() => setIsCancelModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-surface-container hover:bg-surface-container text-on-surface text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer"
                >
                  Keep Order
                </button>
                <button
                  type="submit"
                  disabled={isCancelling}
                  className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-error text-white hover:bg-error/90 text-xs font-bold shadow-2xs transition-all disabled:opacity-50 cursor-pointer"
                >
                  {isCancelling ? (
                    <>
                      <span className="inline-block w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      <span>Cancelling...</span>
                    </>
                  ) : (
                    <span>Confirm Cancellation</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function OrderTrackingPage() {
  return (
    <Suspense
      fallback={
        <div className="py-24 flex flex-col items-center justify-center text-on-surface-variant">
          <span className="material-symbols-outlined text-[36px] text-primary animate-spin mb-2">
            progress_activity
          </span>
          <p className="font-label-md text-label-md">Loading order...</p>
        </div>
      }
    >
      <OrderTrackingContent />
    </Suspense>
  );
}
