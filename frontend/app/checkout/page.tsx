'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';
import { useLocation } from '../../context/LocationContext';
import { api } from '../../lib/api';
import { loadRazorpayScript } from '../../lib/razorpay';
import { Address } from '../../lib/types';

declare global {
  interface Window {
    Razorpay: any;
  }
}

export default function CheckoutPage() {
  const router = useRouter();
  const { user, isLoading: isAuthLoading } = useAuth();
  const { items, subtotal, clearCart } = useCart();
  const { showToast } = useToast();
  const { location, isLocationSelected, openLocationModal } = useLocation();

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>('');
  const [isAddingNewAddress, setIsAddingNewAddress] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);
  const [newAddress, setNewAddress] = useState({
    recipientName: '',
    phone: '',
    houseNo: (location as any)?.houseNo || '',
    building: (location as any)?.building || '',
    streetAddress: (location as any)?.street || location?.locality || location?.formattedAddress || '',
    locality: location?.locality || location?.area || '',
    landmark: (location as any)?.landmark || '',
    pincode: location?.pincode || '',
    city: location?.city || 'Jaipur',
    state: location?.state || 'Rajasthan',
    latitude: location?.latitude,
    longitude: location?.longitude,
    accuracy: location?.accuracy,
    formattedAddress: location?.formattedAddress,
    deliveryInstructions: (location as any)?.deliveryInstructions || '',
  });

  useEffect(() => {
    if (location) {
      setNewAddress((prev) => ({
        ...prev,
        houseNo: (location as any).houseNo || prev.houseNo,
        building: (location as any).building || prev.building,
        streetAddress: prev.streetAddress || (location as any).street || location.locality || location.formattedAddress || '',
        locality: location.locality || location.area || prev.locality,
        landmark: (location as any).landmark || prev.landmark,
        pincode: location.pincode || prev.pincode,
        city: location.city || prev.city,
        state: location.state || prev.state,
        latitude: location.latitude ?? prev.latitude,
        longitude: location.longitude ?? prev.longitude,
        accuracy: location.accuracy ?? prev.accuracy,
        formattedAddress: location.formattedAddress || prev.formattedAddress,
        deliveryInstructions: (location as any).deliveryInstructions || prev.deliveryInstructions,
      }));
    }
  }, [location]);

  const [deliveryInstructions, setDeliveryInstructions] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'ONLINE' | 'COD'>('ONLINE');
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);
  const [isCheckingStatus, setIsCheckingStatus] = useState(false);
  const [pendingOrder, setPendingOrder] = useState<{ _id: string; orderNumber: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Coupon & Promotions State
  const [couponCodeInput, setCouponCodeInput] = useState('');
  const [isApplyingCoupon, setIsApplyingCoupon] = useState(false);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    title: string;
    discountAmount: number;
    discountType: string;
    discountValue: number;
  } | null>(null);

  const [availableQuickCoupons, setAvailableQuickCoupons] = useState<Array<{
    code: string;
    title: string;
    minOrderValue?: number;
  }>>([]);

  useEffect(() => {
    async function loadActiveCoupons() {
      try {
        const res = await api.getActivePromotions();
        if (res.success && res.coupons && res.coupons.length > 0) {
          setAvailableQuickCoupons(
            res.coupons.map((c: any) => ({
              code: c.code,
              title: c.title,
              minOrderValue: c.minOrderValue,
            }))
          );
        } else {
          setAvailableQuickCoupons([]);
        }
      } catch (err) {
        setAvailableQuickCoupons([]);
      }
    }
    loadActiveCoupons();
  }, []);

  // Auto-apply coupon carried over from /cart page
  useEffect(() => {
    if (subtotal <= 0 || appliedCoupon) return;
    try {
      const savedCoupon = sessionStorage.getItem('bm_applied_coupon');
      if (savedCoupon) {
        handleApplyCoupon(savedCoupon);
      }
    } catch {
      // Ignore storage errors
    }
  }, [subtotal]);

  const [freeDeliveryThreshold, setFreeDeliveryThreshold] = useState(500);
  const [deliveryCharge, setDeliveryCharge] = useState(25);

  useEffect(() => {
    api.getSettings()
      .then((res) => {
        if (res.success && res.settings) {
          if (typeof res.settings.freeDeliveryThreshold === 'number') {
            setFreeDeliveryThreshold(res.settings.freeDeliveryThreshold);
          }
          if (typeof res.settings.deliveryCharge === 'number') {
            setDeliveryCharge(res.settings.deliveryCharge);
          }
        }
      })
      .catch(() => {});
  }, []);

  // Delivery fee calculation
  const deliveryFee = subtotal >= freeDeliveryThreshold ? 0 : deliveryCharge;
  const couponDiscount = appliedCoupon ? appliedCoupon.discountAmount : 0;
  const total = Math.max(0, subtotal - couponDiscount + deliveryFee);

  // Ensure user is authenticated
  useEffect(() => {
    if (!isAuthLoading && !user) {
      router.replace('/login?redirect=/checkout');
    }
  }, [user, isAuthLoading, router]);

  // Load saved addresses
  useEffect(() => {
    async function loadAddresses() {
      if (!user) return;
      try {
        const res = await api.getAddresses();
        if (res.success && res.addresses) {
          setAddresses(res.addresses);
          const defaultAddr = res.addresses.find((a: Address) => a.isDefault);
          if (defaultAddr) {
            setSelectedAddressId(defaultAddr._id);
          } else if (res.addresses.length > 0) {
            setSelectedAddressId(res.addresses[0]._id);
          } else {
            setIsAddingNewAddress(true);
          }
        }
      } catch (err) {
        console.error('Failed to fetch addresses:', err);
      }
    }
    loadAddresses();
  }, [user]);

  // Prefill new address recipient with logged in user (only phone, customer will write their name)
  useEffect(() => {
    if (user && !editingAddressId) {
      setNewAddress((prev) => ({
        ...prev,
        recipientName: '',
        phone: user.phone || '',
      }));
    }
  }, [user, editingAddressId]);

  const openEditAddress = (addr: Address, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingAddressId(addr._id);
    setNewAddress({
      recipientName: addr.recipientName || '',
      phone: addr.phone || '',
      houseNo: (addr as any)?.houseNo || '',
      building: (addr as any)?.building || '',
      streetAddress: addr.streetAddress || '',
      locality: (addr as any)?.locality || '',
      landmark: addr.landmark || '',
      pincode: addr.pincode || '',
      city: addr.city || 'Jaipur',
      state: addr.state || 'Rajasthan',
      latitude: addr.latitude,
      longitude: addr.longitude,
      accuracy: addr.accuracy,
      formattedAddress: addr.formattedAddress,
      deliveryInstructions: (addr as any)?.deliveryInstructions || '',
    });
    setIsAddingNewAddress(true);
  };

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingAddressId) {
        const res = await api.updateAddress(editingAddressId, newAddress);
        if (res.success && res.address) {
          setAddresses((prev) =>
            prev.map((a) => (a._id === editingAddressId ? res.address : a))
          );
          setSelectedAddressId(res.address._id);
          setIsAddingNewAddress(false);
          setEditingAddressId(null);
          showToast('Delivery address updated successfully!', 'success');
        }
      } else {
        const res = await api.createAddress(newAddress);
        if (res.success && res.address) {
          setAddresses((prev) => [...prev, res.address]);
          setSelectedAddressId(res.address._id);
          setIsAddingNewAddress(false);
          setEditingAddressId(null);
          showToast('Delivery address saved successfully!', 'success');
        }
      }
    } catch (err: any) {
      showToast(err.message || 'Failed to save address', 'error');
    }
  };

  const handleApplyCoupon = async (codeToApply?: string) => {
    const code = (codeToApply || couponCodeInput).trim().toUpperCase();
    if (!code) {
      setCouponError('Please enter a coupon code');
      return;
    }

    setIsApplyingCoupon(true);
    setCouponError(null);

    try {
      const res = await api.validateCoupon(code, subtotal);
      if (res.success && res.coupon) {
        setAppliedCoupon({
          code: res.coupon.code,
          title: res.coupon.title,
          discountAmount: res.discountAmount,
          discountType: res.coupon.discountType,
          discountValue: res.coupon.discountValue,
        });
        setCouponCodeInput(res.coupon.code);
        showToast(`Coupon ${res.coupon.code} applied! Saved ₹${res.discountAmount}`, 'success');
      } else {
        setCouponError(res.message || 'Invalid coupon code');
        setAppliedCoupon(null);
      }
    } catch (err: any) {
      setCouponError(err.message || 'Failed to apply coupon');
      setAppliedCoupon(null);
    } finally {
      setIsApplyingCoupon(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponCodeInput('');
    setCouponError(null);
    showToast('Coupon removed', 'info');
  };

  const openRazorpayCheckoutModal = async (
    orderObj: { _id: string; orderNumber: string },
    rzpData: { orderId: string; amount: number; currency: string; keyId: string }
  ) => {
    const sdkLoaded = await loadRazorpayScript();
    if (!sdkLoaded || typeof window === 'undefined' || !window.Razorpay) {
      throw new Error(
        'Unable to load Razorpay Checkout SDK. Please check your internet connection and try again.'
      );
    }

    const options = {
      key: rzpData.keyId,
      amount: rzpData.amount,
      currency: rzpData.currency || 'INR',
      name: 'Bhomji Mart',
      description: `Order #${orderObj.orderNumber}`,
      order_id: rzpData.orderId,
      prefill: {
        name: user?.name,
        email: user?.email,
        contact: user?.phone,
      },
      theme: { color: '#003b1b' },
      handler: async function (response: any) {
        try {
          setIsPlacingOrder(true);
          const verifyRes = await api.verifyRazorpayPayment({
            orderId: orderObj._id,
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
          });
          if (!verifyRes.success) {
            throw new Error(verifyRes.message || 'Payment verification failed.');
          }
          clearCart();
          setPendingOrder(null);
          showToast('Payment verified! Order confirmed.', 'success');
          router.push(`/orders/tracking?id=${orderObj._id}&success=true`);
        } catch (verifyErr: any) {
          const msg =
            verifyErr.message ||
            'Payment verification failed. Use "Check Payment Status" or retry from My Orders.';
          setError(msg);
          showToast(msg, 'error');
        } finally {
          setIsPlacingOrder(false);
        }
      },
      modal: {
        ondismiss: function () {
          setIsPlacingOrder(false);
          setError(
            `Payment window closed for Order #${orderObj.orderNumber}. Your cart is safe — click Retry Payment or Check Payment Status.`
          );
          showToast('Payment cancelled. You can safely retry payment.', 'info');
        },
      },
    };

    const razorpayInstance = new window.Razorpay(options);
    razorpayInstance.on('payment.failed', async (failResp: any) => {
      const reason =
        failResp?.error?.description ||
        failResp?.error?.reason ||
        'Payment failed at Razorpay.';
      setIsPlacingOrder(false);
      setError(`Payment failed: ${reason}. You can retry safely below.`);
      showToast(`Payment failed: ${reason}`, 'error');
      await api
        .markPaymentFailed({
          orderId: orderObj._id,
          razorpayPaymentId: failResp?.error?.metadata?.payment_id,
          reason,
        })
        .catch(() => {});
    });
    razorpayInstance.open();
  };

  const handleCheckPendingPaymentStatus = async () => {
    if (!pendingOrder) return;
    setIsCheckingStatus(true);
    setError(null);
    try {
      const res = await api.reconcilePaymentStatus(pendingOrder._id);
      if (res.success && res.order?.paymentStatus === 'Paid') {
        clearCart();
        setPendingOrder(null);
        showToast('Payment confirmed! Redirecting to your order...', 'success');
        router.push(`/orders/tracking?id=${pendingOrder._id}&success=true`);
        return;
      }
      const statusMsg = `Current payment status: ${res.payment?.status || 'pending'}. You can retry payment now.`;
      setError(statusMsg);
      showToast(statusMsg, 'info');
    } catch (err: any) {
      setError(err.message || 'Could not check payment status right now.');
    } finally {
      setIsCheckingStatus(false);
    }
  };

  const handlePlaceOrder = async () => {
    if (!selectedAddressId && !isAddingNewAddress) {
      setError('Please select or enter a valid delivery address.');
      return;
    }

    const selectedAddr = addresses.find((a) => a._id === selectedAddressId);
    const pinToCheck = selectedAddr ? selectedAddr.pincode : newAddress.pincode;

    if (!pinToCheck || !/^\d{6}$/.test(pinToCheck.trim())) {
      setError('Please provide a valid 6-digit postal pincode for delivery.');
      return;
    }

    setIsPlacingOrder(true);
    setError(null);

    try {
      // If switching from an unpaid pending ONLINE order to COD, cancel the unpaid order first to prevent duplicates & stock leaks
      if (paymentMethod === 'COD' && pendingOrder) {
        await api.cancelOrder(pendingOrder._id, 'Switched to Cash on Delivery').catch(() => {});
        setPendingOrder(null);
      }

      // Reuse existing unpaid online order instead of creating duplicate orders on retry
      if (paymentMethod === 'ONLINE' && pendingOrder) {
        const retryRes = await api.createRazorpayOrder(pendingOrder._id);
        if (retryRes.alreadyPaid) {
          clearCart();
          setPendingOrder(null);
          showToast('Payment was already completed! Order confirmed.', 'success');
          router.push(`/orders/tracking?id=${pendingOrder._id}&success=true`);
          return;
        }
        if (!retryRes.success || !retryRes.razorpay) {
          throw new Error(retryRes.message || 'Unable to initialize Razorpay payment');
        }
        await openRazorpayCheckoutModal(pendingOrder, retryRes.razorpay);
        return;
      }

      // Validate pincode delivery serviceability before order placement
      const servRes = await api.checkLocationServiceability(pinToCheck.trim()).catch(() => null);
      if (servRes && !servRes.isServiceable) {
        setError(`Sorry, we do not deliver to pincode ${pinToCheck} yet. Please change your delivery address.`);
        setIsPlacingOrder(false);
        return;
      }

      const fullInstructions = deliveryInstructions
        ? `Grocery Mart Direct Delivery (30–45 mins). Instructions: ${deliveryInstructions}`.trim()
        : 'Grocery Mart Direct Delivery (30–45 mins)';
      const payload: any = {
        items: items.map((i) => ({ productId: i.product._id, quantity: i.quantity })),
        paymentMethod,
        notes: fullInstructions,
      };

      if (appliedCoupon) {
        payload.couponCode = appliedCoupon.code;
      }

      if (selectedAddressId) {
        payload.addressId = selectedAddressId;
      } else {
        payload.shippingAddress = {
          ...newAddress,
          latitude: newAddress.latitude || location?.latitude,
          longitude: newAddress.longitude || location?.longitude,
          accuracy: newAddress.accuracy || location?.accuracy,
          houseNo: newAddress.houseNo || (location as any)?.houseNo,
          building: newAddress.building || (location as any)?.building,
          formattedAddress: newAddress.formattedAddress || location?.formattedAddress,
          deliveryInstructions: deliveryInstructions || newAddress.deliveryInstructions || (location as any)?.deliveryInstructions || '',
        };
      }

      // 1. Create order on backend
      const res = await api.createOrder(payload);

      if (!res.success || !res.order) {
        throw new Error(res.message || 'Failed to create order');
      }

      const createdOrder = res.order;

      // 2. Handle Online Payment with Razorpay Standard Checkout
      if (paymentMethod === 'ONLINE') {
        const rzpData = res.razorpay;
        if (!rzpData || !rzpData.orderId || !rzpData.keyId) {
          throw new Error('Payment gateway order could not be initialized. Please try again.');
        }

        setPendingOrder({ _id: createdOrder._id, orderNumber: createdOrder.orderNumber });
        await openRazorpayCheckoutModal(createdOrder, rzpData);
        return;
      }

      // COD order confirmed
      clearCart();
      showToast('Order confirmed successfully!', 'success');
      router.push(`/orders/tracking?id=${createdOrder._id}&success=true`);
    } catch (err: any) {
      setError(err.message || 'Order placement failed. Please try again.');
      showToast(err.message || 'Order placement failed', 'error');
      setIsPlacingOrder(false);
    }
  };

  if (isAuthLoading || !user) {
    return (
      <div className="py-28 flex flex-col items-center justify-center text-on-surface-variant">
        <span className="material-symbols-outlined text-[36px] text-primary animate-spin mb-2">
          progress_activity
        </span>
        <p className="font-label-md text-label-md">Preparing checkout...</p>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="w-full max-w-md mx-auto px-4 py-28 text-center">
        <div className="p-8 bg-surface-container-lowest rounded-3xl border border-surface-container shadow-xs">
          <span className="material-symbols-outlined text-[48px] text-primary mx-auto mb-2">
            shopping_cart
          </span>
          <h2 className="font-headline-sm text-headline-sm text-on-surface font-bold mb-2">
            Your cart is empty
          </h2>
          <p className="font-body-md text-body-md text-on-surface-variant mb-6">
            Please add groceries before heading to checkout.
          </p>
          <Link
            href="/products"
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-primary text-on-primary font-label-md text-label-md hover:bg-primary-container transition shadow-sm font-bold"
          >
            <span>Browse Aisles</span>
            <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-8 py-space-sm space-y-space-md">
      {/* Progress Stepper Header */}
      <section className="w-full bg-surface-container-lowest rounded-2xl shadow-xs border border-surface-container p-space-md md:p-space-lg">
        <div className="max-w-4xl mx-auto">
          <div className="relative flex items-center justify-between">
            <div className="absolute top-1/2 left-6 right-6 -translate-y-1/2 h-[2px] bg-surface-container-high z-0">
              <div className="h-full bg-primary w-[66%] transition-all duration-500" />
            </div>

            {/* Step 1 */}
            <div className="relative z-10 flex flex-col items-center">
              <div className="w-9 h-9 rounded-full bg-primary text-on-primary flex items-center justify-center font-label-md text-label-md shadow-sm ring-4 ring-primary-fixed">
                <span className="material-symbols-outlined text-[18px]">location_on</span>
              </div>
              <span className="mt-2 font-label-md text-label-md text-primary font-bold">1. Address</span>
              <span className="hidden sm:inline-block text-body-sm font-body-sm text-secondary font-medium">
                Verified
              </span>
            </div>

            {/* Step 2 */}
            <div className="relative z-10 flex flex-col items-center">
              <div className="w-9 h-9 rounded-full bg-primary text-on-primary flex items-center justify-center font-label-md text-label-md shadow-sm">
                <span className="material-symbols-outlined text-[18px]">storefront</span>
              </div>
              <span className="mt-2 font-label-md text-label-md text-primary font-bold">2. Delivery</span>
              <span className="hidden sm:inline-block text-body-sm font-body-sm text-secondary font-medium">
                Grocery Mart Store
              </span>
            </div>

            {/* Step 3 */}
            <div className="relative z-10 flex flex-col items-center">
              <div className="w-9 h-9 rounded-full bg-primary text-on-primary flex items-center justify-center font-label-md text-label-md shadow-sm">
                <span className="material-symbols-outlined text-[18px]">credit_card</span>
              </div>
              <span className="mt-2 font-label-md text-label-md text-primary font-bold">3. Payment</span>
              <span className="hidden sm:inline-block text-body-sm font-body-sm text-secondary font-medium">
                UPI / COD
              </span>
            </div>

            {/* Step 4 */}
            <div className="relative z-10 flex flex-col items-center">
              <div className="w-9 h-9 rounded-full bg-surface-container-highest text-on-surface-variant flex items-center justify-center font-label-md text-label-md">
                <span className="material-symbols-outlined text-[18px]">check_circle</span>
              </div>
              <span className="mt-2 font-label-md text-label-md text-on-surface-variant font-semibold">
                4. Confirmation
              </span>
              <span className="hidden sm:inline-block text-body-sm font-body-sm text-on-surface-variant">
                Instant SMS
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Main Checkout Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-lg items-start">
        {/* LEFT COLUMN: Steps 1, 2, 3 (8 cols) */}
        <div className="lg:col-span-8 flex flex-col gap-space-md">
          {/* SECTION 1: Delivery Address */}
          <section className="bg-surface-container-lowest rounded-2xl shadow-xs border border-surface-container p-space-md md:p-space-lg">
            <div className="flex items-center justify-between pb-space-sm mb-space-md border-b border-surface-container-low">
              <div className="flex items-center gap-space-sm">
                <span className="px-2.5 py-1 bg-primary text-on-primary rounded-full font-label-sm text-label-sm uppercase tracking-wider font-bold">
                  Step 1
                </span>
                <h2 className="font-headline-sm text-headline-sm text-on-surface font-bold">
                  Select Delivery Address
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (isAddingNewAddress) {
                    setIsAddingNewAddress(false);
                    setEditingAddressId(null);
                  } else {
                    setEditingAddressId(null);
                    setNewAddress({
                      recipientName: '',
                      phone: user?.phone || '',
                      houseNo: (location as any)?.houseNo || '',
                      building: (location as any)?.building || '',
                      streetAddress: (location as any)?.street || location?.locality || location?.formattedAddress || '',
                      locality: location?.locality || location?.area || '',
                      landmark: (location as any)?.landmark || '',
                      pincode: location?.pincode || '',
                      city: location?.city || 'Jaipur',
                      state: location?.state || 'Rajasthan',
                      latitude: location?.latitude,
                      longitude: location?.longitude,
                      accuracy: location?.accuracy,
                      formattedAddress: location?.formattedAddress,
                      deliveryInstructions: (location as any)?.deliveryInstructions || '',
                    });
                    setIsAddingNewAddress(true);
                  }
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-container-low hover:bg-surface-container text-primary font-label-md text-label-md transition-colors font-bold cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">
                  {isAddingNewAddress ? 'close' : 'add_circle'}
                </span>
                <span>{isAddingNewAddress ? 'Select Existing' : '+ Add New Address'}</span>
              </button>
            </div>

            {/* Address Cards Grid */}
            {!isAddingNewAddress && addresses.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-space-md mb-space-md">
                {addresses.map((addr) => {
                  const isSelected = selectedAddressId === addr._id;
                  return (
                    <div
                      key={addr._id}
                      onClick={() => setSelectedAddressId(addr._id)}
                      className={`relative flex flex-col p-space-md rounded-xl cursor-pointer transition-all border ${
                        isSelected
                          ? 'bg-surface-container-low/70 border-primary ring-2 ring-primary/20 shadow-xs'
                          : 'bg-surface-container-lowest border-surface-container hover:bg-surface-container-low/40'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-space-xs">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-secondary-fixed text-on-secondary-fixed-variant font-label-sm text-label-sm font-bold">
                          <span className="material-symbols-outlined text-[14px]">home</span>
                          Home
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={(e) => openEditAddress(addr, e)}
                            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-surface-container hover:bg-primary hover:text-on-primary text-on-surface text-xs font-bold transition-all cursor-pointer shadow-2xs"
                            title="Edit Address"
                          >
                            <span className="material-symbols-outlined text-[15px]">edit</span>
                            <span>Edit</span>
                          </button>
                          <span
                            className={`w-5 h-5 rounded-full flex items-center justify-center text-[12px] ${
                              isSelected ? 'bg-primary text-on-primary' : 'bg-surface-container text-outline'
                            }`}
                          >
                            <span className="material-symbols-outlined text-[14px]">check</span>
                          </span>
                        </div>
                      </div>
                      <p className="font-title-md text-title-md text-on-surface font-bold mt-1">
                        {addr.recipientName}
                      </p>
                      <p className="font-body-sm text-body-sm text-on-surface-variant mb-1">{addr.phone}</p>
                      <p className="font-body-sm text-body-sm text-on-surface flex-1 line-clamp-3">
                        {addr.streetAddress}, {addr.city}, {addr.state} - {addr.pincode}
                      </p>
                      {addr.landmark && (
                        <p className="mt-2 text-label-sm text-label-sm text-on-surface-variant font-medium">
                          Landmark: {addr.landmark}
                        </p>
                      )}
                      {addr.isDefault && (
                        <div className="mt-3 pt-2">
                          <span className="text-label-sm text-label-sm bg-surface-container text-primary px-2 py-0.5 rounded-full font-bold">
                            Default Address
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Expandable Add / Edit Address Form */}
            {isAddingNewAddress && (
              <form onSubmit={handleSaveAddress} className="space-y-4 pt-2">
                <div className="flex items-center justify-between pb-2 border-b border-surface-container-low">
                  <h3 className="font-title-md text-title-md text-on-surface font-bold">
                    {editingAddressId ? 'Edit Delivery Address' : 'Add New Delivery Address'}
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      setIsAddingNewAddress(false);
                      setEditingAddressId(null);
                    }}
                    className="p-1 rounded-lg hover:bg-surface-container text-on-surface-variant cursor-pointer"
                    title="Close form"
                  >
                    <span className="material-symbols-outlined text-[20px]">close</span>
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-space-md">
                  <div>
                    <label className="block font-label-sm text-label-sm text-on-surface font-semibold mb-1">
                      Receiver&apos;s Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={newAddress.recipientName}
                      onChange={(e) => setNewAddress({ ...newAddress, recipientName: e.target.value })}
                      placeholder="e.g. Rahul Sharma"
                      className="w-full px-space-md py-2.5 bg-surface-container-low rounded-xl text-on-surface font-body-md text-body-md border border-surface-container focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                  <div>
                    <label className="block font-label-sm text-label-sm text-on-surface font-semibold mb-1">
                      Mobile Number *
                    </label>
                    <input
                      type="tel"
                      required
                      maxLength={10}
                      value={newAddress.phone}
                      onChange={(e) => setNewAddress({ ...newAddress, phone: e.target.value })}
                      placeholder="10-digit mobile number"
                      className="w-full px-space-md py-2.5 bg-surface-container-low rounded-xl text-on-surface font-body-md text-body-md border border-surface-container focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-space-md">
                  <div>
                    <label className="block font-label-sm text-label-sm text-on-surface font-semibold mb-1">
                      Street / Flat / Door / Building No. *
                    </label>
                    <input
                      type="text"
                      required
                      value={newAddress.streetAddress}
                      onChange={(e) => setNewAddress({ ...newAddress, streetAddress: e.target.value })}
                      placeholder="e.g. Flat 402, Green Glen Heights, 12th Main Road"
                      className="w-full px-space-md py-2.5 bg-surface-container-low rounded-xl text-on-surface font-body-md text-body-md border border-surface-container focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                  <div>
                    <label className="block font-label-sm text-label-sm text-on-surface font-semibold mb-1">
                      Landmark (Optional)
                    </label>
                    <input
                      type="text"
                      value={newAddress.landmark}
                      onChange={(e) => setNewAddress({ ...newAddress, landmark: e.target.value })}
                      placeholder="e.g. Opposite Cult Fitness"
                      className="w-full px-space-md py-2.5 bg-surface-container-low rounded-xl text-on-surface font-body-md text-body-md border border-surface-container focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-space-md">
                  <div>
                    <label className="block font-label-sm text-label-sm text-on-surface font-semibold mb-1">
                      City
                    </label>
                    <input
                      type="text"
                      required
                      value={newAddress.city}
                      onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })}
                      className="w-full px-space-md py-2.5 bg-surface-container-low rounded-xl text-on-surface font-body-md text-body-md border border-surface-container focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-label-sm text-label-sm text-on-surface font-semibold mb-1">
                      State
                    </label>
                    <input
                      type="text"
                      required
                      value={newAddress.state}
                      onChange={(e) => setNewAddress({ ...newAddress, state: e.target.value })}
                      className="w-full px-space-md py-2.5 bg-surface-container-low rounded-xl text-on-surface font-body-md text-body-md border border-surface-container focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-label-sm text-label-sm text-on-surface font-semibold mb-1">
                      Pincode
                    </label>
                    <input
                      type="text"
                      maxLength={6}
                      required
                      value={newAddress.pincode}
                      onChange={(e) => setNewAddress({ ...newAddress, pincode: e.target.value })}
                      className="w-full px-space-md py-2.5 bg-surface-container-low rounded-xl text-on-surface font-body-md text-body-md border border-surface-container focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-space-md pt-2">
                  <button
                    type="submit"
                    className="px-6 py-2.5 rounded-xl bg-primary text-on-primary font-label-md text-label-md font-bold hover:bg-primary-container transition shadow-sm cursor-pointer"
                  >
                    {editingAddressId ? 'Update & Deliver Here' : 'Save & Deliver Here'}
                  </button>
                  {addresses.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsAddingNewAddress(false);
                        setEditingAddressId(null);
                      }}
                      className="px-4 py-2.5 rounded-xl bg-surface-container text-on-surface font-label-md text-label-md font-medium hover:bg-surface-container-high transition cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            )}
          </section>

          {/* SECTION 2: Single Store Delivery Details */}
          <section className="bg-surface-container-lowest rounded-2xl shadow-xs border border-surface-container p-space-md md:p-space-lg">
            <div className="flex items-center justify-between pb-space-sm mb-space-md border-b border-surface-container-low">
              <div className="flex items-center gap-space-sm">
                <span className="px-2.5 py-1 bg-primary text-on-primary rounded-full font-label-sm text-label-sm uppercase tracking-wider font-bold">
                  Step 2
                </span>
                <h2 className="font-headline-sm text-headline-sm text-on-surface font-bold">
                  Delivery from Grocery Mart
                </h2>
              </div>
              <span className="inline-flex items-center gap-1 text-secondary font-label-md text-label-md font-bold">
                <span className="material-symbols-outlined text-[18px]">storefront</span>
                Single Store Direct Delivery
              </span>
            </div>

            {/* Single Grocery Mart Store Delivery Card */}
            <div className="p-space-md rounded-2xl bg-surface-container-low/70 border border-primary/40 ring-1 ring-primary/20 mb-space-lg flex flex-col md:flex-row md:items-center justify-between gap-space-md">
              <div className="flex items-start gap-space-md">
                <div className="w-12 h-12 rounded-2xl bg-primary text-on-primary flex items-center justify-center shrink-0 shadow-xs mt-0.5">
                  <span className="material-symbols-outlined text-[28px]">electric_moped</span>
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-secondary-container text-on-secondary-container font-label-sm text-label-sm font-bold">
                      <span className="material-symbols-outlined text-[14px]">bolt</span>
                      Express Store Dispatch
                    </span>
                    <span className="text-xs font-semibold text-primary">
                      • Single Store Fulfillment
                    </span>
                  </div>
                  <h3 className="font-title-lg text-title-lg text-primary font-bold">
                    Doorstep Delivery
                  </h3>
                  <p className="font-body-sm text-body-sm text-on-surface-variant">
                    All items are hand-picked from <strong>Bhomji Mart</strong> and delivered to your doorstep.
                  </p>
                  <p className="text-xs text-on-surface-variant flex items-center gap-1 pt-1">
                    <span className="material-symbols-outlined text-[15px] text-secondary">schedule</span>
                    <span>Store Operating Hours: <strong>7:00 AM – 10:00 PM (Daily)</strong></span>
                  </p>
                </div>
              </div>

              <div className="bg-surface-container-lowest p-3.5 rounded-xl border border-surface-container shrink-0 min-w-[210px] text-center md:text-right">
                <p className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">
                  Estimated Arrival
                </p>
                <p className="font-headline-sm text-headline-sm text-primary font-bold mt-0.5">
                  Same Day Delivery
                </p>
                <span className="inline-block mt-1 text-[11px] font-bold text-secondary bg-secondary-container/30 px-2 py-0.5 rounded-full">
                  Direct from Bhomji Mart
                </span>
              </div>
            </div>

            {/* Special Instructions Chips */}
            <div className="bg-surface-container-low/60 rounded-xl p-space-md border border-surface-container">
              <label className="font-title-md text-title-md text-on-surface font-bold block mb-1">
                Special Delivery Instructions
              </label>
              <div className="flex items-center gap-2 flex-wrap mb-space-sm pt-1">
                {['Leave at door', 'Ring doorbell', 'Leave with security', 'Avoid ringing (baby sleeping)'].map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => setDeliveryInstructions((prev) => (prev ? `${prev}, ${chip}` : chip))}
                    className="px-3 py-1.5 rounded-full bg-surface-container-lowest hover:bg-surface-container text-on-surface font-label-md text-label-md flex items-center gap-1 shadow-xs border border-surface-container transition-all"
                  >
                    <span className="material-symbols-outlined text-[16px] text-secondary">check</span>
                    <span>{chip}</span>
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={deliveryInstructions}
                onChange={(e) => setDeliveryInstructions(e.target.value)}
                placeholder="e.g. Ring twice, leave package at door, gate code 4022"
                className="w-full px-space-md py-2.5 bg-surface-container-lowest rounded-xl text-on-surface font-body-md text-body-md border border-surface-container focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
          </section>

          {/* SECTION 3: Payment Method */}
          <section className="bg-surface-container-lowest rounded-2xl shadow-xs border border-surface-container p-space-md md:p-space-lg">
            <div className="flex items-center justify-between pb-space-sm mb-space-md border-b border-surface-container-low">
              <div className="flex items-center gap-space-sm">
                <span className="px-2.5 py-1 bg-primary text-on-primary rounded-full font-label-sm text-label-sm uppercase tracking-wider font-bold">
                  Step 3
                </span>
                <h2 className="font-headline-sm text-headline-sm text-on-surface font-bold">
                  Select Payment Method
                </h2>
              </div>
              <span className="inline-flex items-center gap-1 text-on-surface-variant font-label-md text-label-md font-semibold">
                <span className="material-symbols-outlined text-secondary text-[18px]">lock</span>
                Secure Payment
              </span>
            </div>

            <div className="space-y-space-md">
              {/* Payment Option 1: Online Payment */}
              <div
                onClick={() => setPaymentMethod('ONLINE')}
                className={`rounded-2xl p-space-md transition-all cursor-pointer border ${
                  paymentMethod === 'ONLINE'
                    ? 'bg-surface-container-low/70 border-primary ring-2 ring-primary/20'
                    : 'bg-surface-container-lowest border-surface-container hover:bg-surface-container-low/40'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-space-sm">
                    <div
                      className={`mt-1 w-5 h-5 rounded-full flex items-center justify-center text-[12px] ${
                        paymentMethod === 'ONLINE' ? 'bg-primary text-on-primary' : 'bg-surface-container text-outline'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[14px]">check</span>
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-title-md text-title-md text-on-surface font-bold">
                          Online Payment (Instant &amp; Contactless)
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-secondary-fixed text-on-secondary-fixed-variant font-label-sm text-label-sm font-bold">
                          Recommended
                        </span>
                      </div>
                      <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
                        UPI (Google Pay, PhonePe, Paytm), Cards &amp; NetBanking
                      </p>
                    </div>
                  </div>
                </div>

                {paymentMethod === 'ONLINE' && (
                  <div className="mt-space-md pt-space-md bg-surface-container-lowest rounded-xl p-space-md border border-surface-container flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2.5 py-1 rounded-md bg-surface-container text-on-surface font-label-sm text-label-sm font-bold">
                        Google Pay
                      </span>
                      <span className="px-2.5 py-1 rounded-md bg-surface-container text-on-surface font-label-sm text-label-sm font-bold">
                        PhonePe
                      </span>
                      <span className="px-2.5 py-1 rounded-md bg-surface-container text-on-surface font-label-sm text-label-sm font-bold">
                        Paytm
                      </span>
                      <span className="px-2.5 py-1 rounded-md bg-surface-container text-on-surface font-label-sm text-label-sm font-bold">
                        Cards / NetBanking
                      </span>
                    </div>
                    <span className="text-secondary font-label-sm text-label-sm font-bold">
                      Protected by Razorpay
                    </span>
                  </div>
                )}
              </div>

              {/* Payment Option 2: Cash On Delivery */}
              <div
                onClick={() => setPaymentMethod('COD')}
                className={`rounded-2xl p-space-md transition-all cursor-pointer border ${
                  paymentMethod === 'COD'
                    ? 'bg-surface-container-low/70 border-primary ring-2 ring-primary/20'
                    : 'bg-surface-container-lowest border-surface-container hover:bg-surface-container-low/40'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-space-sm">
                    <div
                      className={`mt-1 w-5 h-5 rounded-full flex items-center justify-center text-[12px] ${
                        paymentMethod === 'COD' ? 'bg-primary text-on-primary' : 'bg-surface-container text-outline'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[14px]">check</span>
                    </div>
                    <div>
                      <span className="font-title-md text-title-md text-on-surface font-bold">
                        Cash / UPI on Delivery
                      </span>
                      <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
                        Pay with cash or scan delivery partner&apos;s verified QR at doorstep
                      </p>
                    </div>
                  </div>
                  <span className="material-symbols-outlined text-on-surface-variant">payments</span>
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN: Order Summary & Bill Breakdown (4 cols sticky) */}
        <div className="lg:col-span-4 flex flex-col gap-space-md lg:sticky lg:top-36">
          <div className="bg-surface-container-lowest rounded-2xl shadow-xs border border-surface-container p-space-md md:p-space-lg flex flex-col gap-space-md">
            <div className="flex items-center justify-between pb-space-sm border-b border-surface-container-low">
              <h2 className="font-headline-sm text-headline-sm text-on-surface font-bold">Order Summary</h2>
              <span className="px-2.5 py-0.5 rounded-full bg-surface-container font-label-sm text-label-sm text-on-surface font-bold">
                {(() => {
                  const totalUnits = items.reduce((sum, item) => sum + item.quantity, 0);
                  return `${totalUnits} ${totalUnits === 1 ? 'item' : 'items'}`;
                })()}
              </span>
            </div>

            {/* Mini Items Preview */}
            <div className="space-y-space-sm max-h-48 overflow-y-auto pr-1">
              {items.map(({ product, quantity }) => (
                <div key={product._id} className="flex items-center justify-between text-body-sm font-body-sm">
                  <div className="flex items-center gap-1.5 truncate max-w-[200px]">
                    <span className="truncate">
                      {quantity}x {product.name}
                    </span>
                    {product.campaign && (
                      <span
                        className="text-[10px] font-bold px-1.5 py-0.5 rounded shrink-0"
                        style={{
                          backgroundColor: `${product.campaign.badgeColor || '#005429'}18`,
                          color: product.campaign.badgeColor || '#005429',
                        }}
                      >
                        {product.campaign.badgeText}
                      </span>
                    )}
                  </div>
                  <span className="font-bold text-on-surface">₹{product.sellingPrice * quantity}</span>
                </div>
              ))}
            </div>

            {/* Blinkit-Style Coupons & Offers Section */}
            <div className="p-3.5 bg-surface-container-low/60 rounded-2xl border border-surface-container flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-label-md text-label-md text-on-surface font-bold">
                  <span className="material-symbols-outlined text-[18px] text-primary">local_offer</span>
                  Avail Promo Code
                </span>
                {appliedCoupon && (
                  <span className="text-[11px] font-bold text-secondary bg-secondary-container/40 px-2 py-0.5 rounded-full">
                    Applied
                  </span>
                )}
              </div>

              {appliedCoupon ? (
                <div className="p-2.5 bg-secondary-container/20 border border-secondary/30 rounded-xl flex items-center justify-between">
                  <div className="flex items-start gap-2">
                    <span className="material-symbols-outlined text-[18px] text-secondary mt-0.5">check_circle</span>
                    <div>
                      <p className="font-label-sm text-label-sm font-bold text-secondary">
                        {appliedCoupon.code} Applied
                      </p>
                      <p className="text-[11px] text-on-surface-variant">
                        Saving ₹{appliedCoupon.discountAmount} ({appliedCoupon.title})
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleRemoveCoupon}
                    className="text-xs font-bold text-error hover:underline px-2 py-1"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={couponCodeInput}
                      onChange={(e) => {
                        setCouponCodeInput(e.target.value.toUpperCase());
                        if (couponError) setCouponError(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleApplyCoupon();
                        }
                      }}
                      placeholder="e.g. FRESH20"
                      className="w-full px-3 py-2 bg-surface-container-lowest rounded-xl text-on-surface font-label-md text-label-md border border-surface-container uppercase tracking-wider focus:outline-none focus:ring-2 focus:ring-primary font-bold placeholder:font-normal placeholder:normal-case"
                    />
                    <button
                      type="button"
                      disabled={isApplyingCoupon || !couponCodeInput.trim()}
                      onClick={() => handleApplyCoupon()}
                      className="px-4 py-2 bg-primary hover:bg-primary-container text-on-primary font-label-md text-label-md rounded-xl font-bold transition disabled:opacity-40 shrink-0"
                    >
                      {isApplyingCoupon ? '...' : 'APPLY'}
                    </button>
                  </div>

                  {couponError && (
                    <p className="text-xs text-error font-medium flex items-center gap-1">
                      <span className="material-symbols-outlined text-[14px]">error</span>
                      {couponError}
                    </p>
                  )}

                  {/* Available Quick Suggestion Chips */}
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {availableQuickCoupons.map((c) => (
                      <button
                        key={c.code}
                        type="button"
                        onClick={() => handleApplyCoupon(c.code)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-surface-container-lowest border border-dashed border-primary/40 text-primary font-label-sm text-label-sm hover:bg-primary/5 transition font-bold"
                        title={c.title}
                      >
                        <span className="material-symbols-outlined text-[13px]">percent</span>
                        <span>{c.code}</span>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Price Ledger Breakdown */}
            <div className="flex flex-col gap-2 pt-space-sm border-t border-surface-container-low font-body-md text-body-md text-on-surface-variant">
              <div className="flex justify-between items-center">
                <span>Items Subtotal</span>
                <span className="text-on-surface font-semibold">₹{subtotal.toFixed(0)}</span>
              </div>
              {appliedCoupon && (
                <div className="flex justify-between items-center text-secondary font-bold">
                  <span className="flex items-center gap-1">
                    <span className="material-symbols-outlined text-[16px]">local_offer</span>
                    Coupon ({appliedCoupon.code})
                  </span>
                  <span>-₹{couponDiscount.toFixed(0)}</span>
                </div>
              )}
              <div className="flex justify-between items-center">
                <span>Delivery Charge</span>
                {deliveryFee === 0 ? (
                  <span className="bg-secondary/15 text-on-secondary-container font-label-sm text-label-sm font-bold px-2 py-0.5 rounded">
                    FREE
                  </span>
                ) : (
                  <span className="text-on-surface font-semibold">₹{deliveryFee}</span>
                )}
              </div>
              <div className="flex justify-between items-center">
                <span>Packaging &amp; Sanitization</span>
                <span className="bg-secondary/15 text-on-secondary-container font-label-sm text-label-sm font-bold px-2 py-0.5 rounded">
                  FREE
                </span>
              </div>
            </div>

            {/* Total to pay block */}
            <div className="bg-surface-container-low p-space-md rounded-2xl flex flex-col gap-1 border border-surface-container">
              <div className="flex items-baseline justify-between">
                <span className="font-headline-sm text-headline-sm text-primary font-bold">To Pay</span>
                <span className="font-display-lg text-display-lg-mobile md:text-display-lg text-primary font-bold">
                  ₹{total.toFixed(0)}
                </span>
              </div>
              <div className="flex items-center justify-between text-body-sm font-body-sm text-on-surface-variant">
                <span>Inclusive of all taxes</span>
                {couponDiscount > 0 && (
                  <span className="text-xs font-bold text-secondary bg-secondary-container/30 px-2 py-0.5 rounded-full">
                    🎉 Saved ₹{couponDiscount.toFixed(0)}
                  </span>
                )}
              </div>
            </div>

            {error && (
              <div className="p-3 bg-error-container text-on-error-container text-body-sm font-body-sm rounded-xl">
                {error}
              </div>
            )}

            {/* Place Order CTA Button */}
            <button
              type="button"
              disabled={isPlacingOrder || isCheckingStatus}
              onClick={handlePlaceOrder}
              className="w-full py-4 px-space-md rounded-xl bg-primary hover:bg-primary-container text-on-primary font-label-lg text-label-lg font-bold flex items-center justify-center gap-space-sm shadow-md hover:shadow-lg transition-all active:scale-[0.98] disabled:opacity-50 cursor-pointer"
            >
              {isPlacingOrder ? (
                <>
                  <span className="material-symbols-outlined text-[20px] animate-spin">
                    progress_activity
                  </span>
                  <span>Processing Payment...</span>
                </>
              ) : (
                <>
                  <span>
                    {pendingOrder && paymentMethod === 'ONLINE'
                      ? `Retry Razorpay Payment (#${pendingOrder.orderNumber})`
                      : paymentMethod === 'ONLINE'
                      ? 'Pay Securely with Razorpay'
                      : 'Place COD Order'}
                  </span>
                  <span className="material-symbols-outlined text-[20px]">arrow_forward</span>
                </>
              )}
            </button>

            {pendingOrder && paymentMethod === 'ONLINE' && (
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  disabled={isCheckingStatus || isPlacingOrder}
                  onClick={handleCheckPendingPaymentStatus}
                  className="w-full py-2.5 px-space-md rounded-xl border border-primary/30 bg-surface-container-low hover:bg-surface-container text-primary font-label-md text-label-md font-bold flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
                >
                  <span className={`material-symbols-outlined text-[18px] ${isCheckingStatus ? 'animate-spin' : ''}`}>
                    {isCheckingStatus ? 'progress_activity' : 'sync'}
                  </span>
                  <span>{isCheckingStatus ? 'Checking Razorpay Status...' : 'Check Payment Status'}</span>
                </button>
              </div>
            )}

            {/* Reassurance Badges */}
            <div className="flex flex-col gap-2 pt-space-xs text-on-surface-variant font-body-sm text-body-sm border-t border-surface-container-low">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-secondary text-[18px]">verified_user</span>
                <span>100% Freshness guaranteed</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-secondary text-[18px]">schedule</span>
                <span>Guaranteed dispatch in selected slot</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
