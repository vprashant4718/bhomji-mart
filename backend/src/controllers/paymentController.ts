import { Request, Response, NextFunction } from 'express';
import { Order, IOrder } from '../models/Order.js';
import { Payment, IPayment } from '../models/Payment.js';
import { Notification } from '../models/Notification.js';
import { Address } from '../models/Address.js';
import { Promotion } from '../models/Promotion.js';
import { validateAndApplyCoupon, redeemCouponAtomically, rollbackCouponRedemption } from '../services/promotionService.js';
import {
  getStoreSettings,
  generateOrderNumber,
  validateAndCalculateCart,
  decrementProductStock,
  restoreProductStock,
} from '../services/orderService.js';
import {
  createRazorpayOrder,
  verifyRazorpaySignature,
  fetchRazorpayPayment,
  fetchRazorpayOrderPayments,
  validateRazorpayConfig,
} from '../services/razorpayService.js';
import { ENV } from '../config/env.js';
import { emitToAdmins, emitToUser } from '../services/socketService.js';

/**
 * Strips any sensitive fields before storing Razorpay payment metadata.
 */
export const sanitizeRazorpayEntity = (entity: Record<string, any> | null | undefined) => {
  if (!entity || typeof entity !== 'object') return undefined;
  return {
    id: entity.id,
    entity: entity.entity,
    order_id: entity.order_id,
    amount: entity.amount,
    currency: entity.currency,
    status: entity.status,
    method: entity.method,
    captured: entity.captured,
    amount_refunded: entity.amount_refunded,
    refund_status: entity.refund_status,
    error_code: entity.error_code,
    error_description: entity.error_description,
    created_at: entity.created_at,
  };
};

/**
 * Idempotently transitions a Payment to `captured` and an Order to `Paid` / `Confirmed`.
 */
export const finalizeCapturedPayment = async (
  order: IOrder,
  payment: IPayment,
  rzpPayment: Record<string, any>,
  signature?: string
): Promise<{ order: IOrder; payment: IPayment; newlyCaptured: boolean }> => {
  const alreadyCaptured =
    payment.status === 'captured' ||
    payment.status === 'Successful' ||
    order.paymentStatus === 'Paid';

  payment.status = 'captured';
  payment.razorpayPaymentId = rzpPayment.id || payment.razorpayPaymentId;
  if (signature) {
    payment.razorpaySignature = signature;
  }
  if (rzpPayment.method) {
    payment.method = String(rzpPayment.method);
  }
  if (!payment.paidAt) {
    payment.paidAt = new Date();
  }
  payment.verifiedAt = new Date();
  payment.lastReconciledAt = new Date();
  payment.failureReason = undefined;
  payment.rawResponse = sanitizeRazorpayEntity(rzpPayment);
  await payment.save();

  if (order.paymentStatus !== 'Paid') {
    order.paymentStatus = 'Paid';
  }
  if (order.orderStatus === 'Pending') {
    order.orderStatus = 'Confirmed';
  }
  await order.save();

  if (!alreadyCaptured) {
    // Notify Admin only once payment is verified
    const existingAdminNotif = await Notification.findOne({
      referenceId: order._id.toString(),
      type: 'NEW_ORDER',
    });
    if (!existingAdminNotif) {
      const adminNotif = await Notification.create({
        type: 'NEW_ORDER',
        title: 'New Paid Order Received',
        message: `Order #${order.orderNumber} paid ₹${order.total} via Razorpay (${payment.method || 'Online'})`,
        referenceId: order._id.toString(),
        isRead: false,
      });
      emitToAdmins('notification:new', { notification: adminNotif });
    }

    if (order.customer) {
      const custNotif = await Notification.create({
        recipient: order.customer,
        type: 'ORDER_STATUS',
        title: `Payment Confirmed for #${order.orderNumber}`,
        message: `Your payment of ₹${order.total} is verified and order #${order.orderNumber} is Confirmed.`,
        referenceId: order._id.toString(),
        isRead: false,
      });
      emitToUser(order.customer.toString(), 'payment:confirmed', {
        orderId: order._id.toString(),
        orderNumber: order.orderNumber,
        orderStatus: order.orderStatus,
        paymentStatus: order.paymentStatus,
        payment: {
          status: payment.status,
          method: payment.method,
          razorpayOrderId: payment.razorpayOrderId,
          razorpayPaymentId: payment.razorpayPaymentId,
          paidAt: payment.paidAt,
        },
      });
      emitToUser(order.customer.toString(), 'order:status_updated', {
        orderId: order._id.toString(),
        orderNumber: order.orderNumber,
        orderStatus: order.orderStatus,
        paymentStatus: order.paymentStatus,
      });
      emitToUser(order.customer.toString(), 'notification:new', { notification: custNotif });
    }

    emitToAdmins('order:new', {
      orderId: order._id.toString(),
      orderNumber: order.orderNumber,
      total: order.total,
      paymentMethod: order.paymentMethod,
      orderStatus: order.orderStatus,
      paymentStatus: order.paymentStatus,
    });
    emitToAdmins('payment:captured', {
      orderId: order._id.toString(),
      orderNumber: order.orderNumber,
      amount: payment.amount,
      method: payment.method,
      razorpayPaymentId: payment.razorpayPaymentId,
    });
  }

  return { order, payment, newlyCaptured: !alreadyCaptured };
};

/**
 * Reconciles an order's payment state against Razorpay's server-side Orders/Payments API.
 */
export const reconcileOrderWithRazorpay = async (
  order: IOrder,
  payment: IPayment
): Promise<{ order: IOrder; payment: IPayment; reconciled: boolean }> => {
  if (!payment.razorpayOrderId || order.paymentMethod !== 'ONLINE') {
    return { order, payment, reconciled: false };
  }

  const rzpPaymentsRes = await fetchRazorpayOrderPayments(payment.razorpayOrderId);
  const items: any[] = Array.isArray(rzpPaymentsRes?.items) ? rzpPaymentsRes.items : [];

  const expectedPaise = Math.round(order.total * 100);
  const captured = items.find(
    (p) =>
      p.status === 'captured' &&
      String(p.currency || 'INR').toUpperCase() === 'INR' &&
      Number(p.amount) === expectedPaise
  );

  if (captured) {
    const result = await finalizeCapturedPayment(order, payment, captured);
    return { order: result.order, payment: result.payment, reconciled: true };
  }

  const authorized = items.find(
    (p) =>
      p.status === 'authorized' &&
      String(p.currency || 'INR').toUpperCase() === 'INR' &&
      Number(p.amount) === expectedPaise
  );

  if (authorized && payment.status !== 'captured' && payment.status !== 'Successful') {
    payment.status = 'authorized';
    payment.razorpayPaymentId = authorized.id;
    payment.method = authorized.method || payment.method;
    payment.lastReconciledAt = new Date();
    payment.rawResponse = sanitizeRazorpayEntity(authorized);
    await payment.save();
    return { order, payment, reconciled: true };
  }

  const latestFailed = items.find((p) => p.status === 'failed');
  if (
    latestFailed &&
    payment.status !== 'captured' &&
    payment.status !== 'Successful' &&
    order.paymentStatus !== 'Paid'
  ) {
    payment.status = 'failed';
    payment.razorpayPaymentId = latestFailed.id;
    payment.failureReason = latestFailed.error_description || 'Payment failed at gateway';
    payment.lastReconciledAt = new Date();
    payment.rawResponse = sanitizeRazorpayEntity(latestFailed);
    await payment.save();

    order.paymentStatus = 'Failed';
    await order.save();
    return { order, payment, reconciled: true };
  }

  payment.lastReconciledAt = new Date();
  await payment.save();
  return { order, payment, reconciled: false };
};

/**
 * POST /api/payments/create-order (and /api/payments/razorpay/create-order)
 * Supports:
 * 1) Existing unpaid order retry via { orderId }
 * 2) Direct cart checkout via { items, addressId | shippingAddress, couponCode, notes }
 */
export const createRazorpayOrderEndpoint = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const configStatus = validateRazorpayConfig();
    if (!configStatus.configured) {
      res.status(503).json({
        success: false,
        message: configStatus.reason || 'Razorpay payment gateway is not configured.',
      });
      return;
    }

    const userId = req.user?._id;
    const { orderId, items, addressId, shippingAddress, notes, couponCode } = req.body;

    let order: IOrder | null = null;

    if (orderId) {
      order = await Order.findOne({ _id: orderId, customer: userId });
      if (!order) {
        res.status(404).json({
          success: false,
          message: 'Order not found',
        });
        return;
      }

      if (order.paymentStatus === 'Paid') {
        res.status(400).json({
          success: false,
          message: 'Order has already been paid',
        });
        return;
      }

      if (order.orderStatus === 'Cancelled') {
        res.status(400).json({
          success: false,
          message: 'Cannot initiate payment for a cancelled order',
        });
        return;
      }

      // Check existing Payment record to prevent duplicate Razorpay orders
      const existingPayment = await Payment.findOne({ order: order._id });
      if (existingPayment?.razorpayOrderId) {
        // First reconcile in case customer paid and closed browser
        const reconciled = await reconcileOrderWithRazorpay(order, existingPayment).catch(() => null);
        if (reconciled?.order.paymentStatus === 'Paid') {
          res.status(200).json({
            success: true,
            alreadyPaid: true,
            message: 'Payment was already completed and has been confirmed.',
            order: reconciled.order,
          });
          return;
        }

        // Reuse existing active Razorpay order if it hasn't failed and amount matches
        if (
          ['created', 'pending', 'Pending'].includes(existingPayment.status) &&
          existingPayment.amount === order.total
        ) {
          res.status(200).json({
            success: true,
            razorpay: {
              orderId: existingPayment.razorpayOrderId,
              amount: Math.round(order.total * 100),
              currency: 'INR',
              keyId: ENV.RAZORPAY_KEY_ID.trim(),
            },
            order: {
              id: order._id,
              orderNumber: order.orderNumber,
              total: order.total,
            },
          });
          return;
        }
      }
    } else if (Array.isArray(items) && items.length > 0) {
      // Create order from trusted backend cart calculation
      const settings = await getStoreSettings();
      let finalAddress: any;

      if (addressId) {
        const savedAddress = await Address.findOne({ _id: addressId, user: userId });
        if (!savedAddress) {
          res.status(400).json({ success: false, message: 'Selected address not found' });
          return;
        }
        finalAddress = {
          recipientName: savedAddress.recipientName,
          phone: savedAddress.phone,
          streetAddress: savedAddress.streetAddress,
          houseNo: savedAddress.houseNo,
          building: savedAddress.building,
          locality: savedAddress.locality,
          landmark: savedAddress.landmark,
          formattedAddress: savedAddress.formattedAddress,
          pincode: savedAddress.pincode,
          city: savedAddress.city,
          state: savedAddress.state,
          latitude: savedAddress.latitude,
          longitude: savedAddress.longitude,
          accuracy: savedAddress.accuracy,
          deliveryInstructions: savedAddress.deliveryInstructions || notes,
        };
      } else if (shippingAddress) {
        finalAddress = {
          recipientName: shippingAddress.recipientName,
          phone: shippingAddress.phone,
          streetAddress: shippingAddress.streetAddress,
          houseNo: shippingAddress.houseNo,
          building: shippingAddress.building,
          locality: shippingAddress.locality,
          landmark: shippingAddress.landmark,
          formattedAddress: shippingAddress.formattedAddress,
          pincode: shippingAddress.pincode,
          city: shippingAddress.city || 'Jaipur',
          state: shippingAddress.state || 'Rajasthan',
          latitude: shippingAddress.latitude,
          longitude: shippingAddress.longitude,
          accuracy: shippingAddress.accuracy,
          deliveryInstructions: shippingAddress.deliveryInstructions || notes,
        };
      } else {
        res.status(400).json({
          success: false,
          message: 'Please provide either orderId, addressId, or shippingAddress',
        });
        return;
      }

      if (!settings.serviceablePincodes.includes(finalAddress.pincode)) {
        res.status(400).json({
          success: false,
          message: `Delivery is not available in pincode ${finalAddress.pincode}`,
        });
        return;
      }

      const cart = await validateAndCalculateCart(items);
      if (cart.subtotal < settings.minimumOrderValue) {
        res.status(400).json({
          success: false,
          message: `Minimum order amount is ₹${settings.minimumOrderValue}. Current subtotal: ₹${cart.subtotal}`,
        });
        return;
      }

      let discountAmount = 0;
      let appliedCouponCode: string | undefined;
      let redeemedCouponId: any = null;
      if (couponCode) {
        const cRes = await validateAndApplyCoupon(couponCode, cart.subtotal);
        const redeemed = await redeemCouponAtomically(cRes.coupon._id);
        if (!redeemed) {
          res.status(400).json({
            success: false,
            message: `Coupon code "${cRes.coupon.code}" has reached its maximum redemptions.`,
          });
          return;
        }
        discountAmount = cRes.discountAmount;
        appliedCouponCode = cRes.coupon.code;
        redeemedCouponId = cRes.coupon._id;
      }

      const deliveryFee =
        cart.subtotal >= settings.freeDeliveryThreshold ? 0 : settings.deliveryCharge;
      const total = Math.max(0, cart.subtotal - discountAmount) + deliveryFee;

      try {
        await decrementProductStock(cart.items);
      } catch (stockErr) {
        await rollbackCouponRedemption(redeemedCouponId);
        throw stockErr;
      }
      const orderNumber = generateOrderNumber();

      try {
        order = await Order.create({
          orderNumber,
          customer: userId,
          items: cart.items,
          subtotal: cart.subtotal,
          discountAmount,
          couponCode: appliedCouponCode,
          deliveryFee,
          total,
          orderStatus: 'Pending',
          paymentMethod: 'ONLINE',
          paymentStatus: 'Pending',
          shippingAddress: finalAddress,
          notes,
        });
      } catch (err) {
        await restoreProductStock(cart.items);
        await rollbackCouponRedemption(redeemedCouponId);
        throw err;
      }
    } else {
      res.status(400).json({
        success: false,
        message: 'Either orderId or cart items must be provided.',
      });
      return;
    }

    const rzpOrder = await createRazorpayOrder(order.total, order.orderNumber, {
      internalOrderId: order._id.toString(),
      orderNumber: order.orderNumber,
      customerId: String(userId),
    });

    await Payment.findOneAndUpdate(
      { order: order._id },
      {
        order: order._id,
        customer: userId,
        amount: order.total,
        currency: 'INR',
        gateway: 'Razorpay',
        razorpayOrderId: rzpOrder.orderId,
        status: 'created',
        failureReason: undefined,
      },
      { upsert: true, new: true }
    );

    if (order.paymentStatus === 'Failed') {
      order.paymentStatus = 'Pending';
      await order.save();
    }

    res.status(200).json({
      success: true,
      razorpay: rzpOrder,
      order: {
        id: order._id,
        _id: order._id,
        orderNumber: order.orderNumber,
        total: order.total,
        orderStatus: order.orderStatus,
        paymentStatus: order.paymentStatus,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/payments/verify (and /api/payments/razorpay/verify)
 * Mandatory server-side cryptographic + Razorpay API verification.
 */
export const verifyRazorpayPaymentEndpoint = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const orderId = req.body.orderId;
    const suppliedRazorpayOrderId =
      req.body.razorpay_order_id || req.body.razorpayOrderId;
    const razorpayPaymentId =
      req.body.razorpay_payment_id || req.body.razorpayPaymentId;
    const razorpaySignature =
      req.body.razorpay_signature || req.body.razorpaySignature;

    if (!orderId || !razorpayPaymentId || !razorpaySignature) {
      res.status(400).json({
        success: false,
        message: 'Missing required Razorpay verification fields.',
      });
      return;
    }

    const order = await Order.findOne({
      _id: orderId,
      customer: req.user?._id,
    });

    if (!order) {
      res.status(404).json({
        success: false,
        message: 'Order not found',
      });
      return;
    }

    const payment = await Payment.findOne({ order: order._id });
    if (!payment || !payment.razorpayOrderId) {
      res.status(404).json({
        success: false,
        message: 'No Razorpay payment session found for this order.',
      });
      return;
    }

    // Prevent replay and duplicate verification
    if (
      order.paymentStatus === 'Paid' ||
      payment.status === 'captured' ||
      payment.status === 'Successful'
    ) {
      res.status(409).json({
        success: false,
        message: 'Payment has already been verified for this order.',
      });
      return;
    }

    // Reject mismatched Razorpay order IDs
    if (
      suppliedRazorpayOrderId &&
      suppliedRazorpayOrderId !== payment.razorpayOrderId
    ) {
      res.status(400).json({
        success: false,
        message: 'Razorpay order ID does not match the trusted order record.',
      });
      return;
    }

    // Verify HMAC SHA256 using the TRUSTED razorpayOrderId from DB
    const isValid = verifyRazorpaySignature(
      payment.razorpayOrderId,
      String(razorpayPaymentId),
      String(razorpaySignature)
    );

    if (!isValid) {
      payment.status = 'failed';
      payment.failureReason = 'Invalid cryptographic payment signature';
      payment.rawResponse = {
        razorpay_order_id: suppliedRazorpayOrderId,
        razorpay_payment_id: razorpayPaymentId,
        reason: 'signature_mismatch',
      };
      await payment.save();

      order.paymentStatus = 'Failed';
      await order.save();

      res.status(400).json({
        success: false,
        message: 'Payment verification failed. Invalid signature.',
      });
      return;
    }

    // Double-verify payment state, amount, and currency directly with Razorpay API
    const rzpPayment = await fetchRazorpayPayment(String(razorpayPaymentId));
    const expectedAmountPaise = Math.round(order.total * 100);

    if (rzpPayment.order_id !== payment.razorpayOrderId) {
      res.status(400).json({
        success: false,
        message: 'Payment does not belong to the expected Razorpay order.',
      });
      return;
    }

    if (
      String(rzpPayment.currency || 'INR').toUpperCase() !== 'INR' ||
      Number(rzpPayment.amount) !== expectedAmountPaise
    ) {
      payment.status = 'failed';
      payment.failureReason = 'Payment amount or currency mismatch with order total';
      payment.rawResponse = sanitizeRazorpayEntity(rzpPayment);
      await payment.save();

      res.status(400).json({
        success: false,
        message: 'Payment amount mismatch detected. Verification rejected.',
      });
      return;
    }

    if (rzpPayment.status === 'captured') {
      const finalized = await finalizeCapturedPayment(
        order,
        payment,
        rzpPayment,
        String(razorpaySignature)
      );

      res.status(200).json({
        success: true,
        message: 'Payment verified and order confirmed successfully',
        order: finalized.order,
        payment: {
          status: finalized.payment.status,
          method: finalized.payment.method,
          razorpayOrderId: finalized.payment.razorpayOrderId,
          razorpayPaymentId: finalized.payment.razorpayPaymentId,
          paidAt: finalized.payment.paidAt,
        },
      });
      return;
    }

    if (rzpPayment.status === 'authorized') {
      payment.status = 'authorized';
      payment.razorpayPaymentId = rzpPayment.id;
      payment.razorpaySignature = String(razorpaySignature);
      payment.method = rzpPayment.method || payment.method;
      payment.verifiedAt = new Date();
      payment.rawResponse = sanitizeRazorpayEntity(rzpPayment);
      await payment.save();

      res.status(202).json({
        success: true,
        message: 'Payment authorized and awaiting capture confirmation.',
        order,
        paymentStatus: 'authorized',
      });
      return;
    }

    payment.status = 'failed';
    payment.razorpayPaymentId = rzpPayment.id;
    payment.failureReason = rzpPayment.error_description || `Unexpected payment state: ${rzpPayment.status}`;
    payment.rawResponse = sanitizeRazorpayEntity(rzpPayment);
    await payment.save();

    order.paymentStatus = 'Failed';
    await order.save();

    res.status(400).json({
      success: false,
      message: 'Payment was not captured at Razorpay.',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/payments/mark-failed
 * Records a Razorpay Checkout failure callback safely without marking paid orders failed.
 */
export const markPaymentFailedEndpoint = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { orderId, razorpayPaymentId, reason } = req.body;
    const order = await Order.findOne({ _id: orderId, customer: req.user?._id });

    if (!order) {
      res.status(404).json({ success: false, message: 'Order not found' });
      return;
    }

    if (order.paymentStatus === 'Paid') {
      res.status(200).json({
        success: true,
        message: 'Order is already paid.',
        order,
      });
      return;
    }

    const payment = await Payment.findOne({ order: order._id });
    if (payment && payment.status !== 'captured' && payment.status !== 'Successful') {
      payment.status = 'failed';
      if (razorpayPaymentId) payment.razorpayPaymentId = String(razorpayPaymentId);
      payment.failureReason = reason ? String(reason).slice(0, 300) : 'Payment failed or cancelled by user';
      await payment.save();
    }

    order.paymentStatus = 'Failed';
    await order.save();

    res.status(200).json({
      success: true,
      message: 'Payment failure recorded. You can retry payment from My Orders.',
      order,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/payments/status/:orderId
 * POST /api/payments/reconcile/:orderId
 * Checks and reconciles payment status with Razorpay API for the order owner or Admin.
 */
export const getOrReconcilePaymentStatusEndpoint = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { orderId } = req.params;
    const order = await Order.findById(orderId);

    if (!order) {
      res.status(404).json({ success: false, message: 'Order not found' });
      return;
    }

    const isOwner = order.customer?.toString() === req.user?._id?.toString();
    const isAdmin = req.user?.role === 'admin';
    if (!isOwner && !isAdmin) {
      res.status(403).json({ success: false, message: 'Access denied to this payment record' });
      return;
    }

    const payment = await Payment.findOne({ order: order._id });
    if (!payment) {
      res.status(404).json({ success: false, message: 'Payment record not found' });
      return;
    }

    // Reconcile against Razorpay if still pending/created/authorized/failed
    if (
      order.paymentMethod === 'ONLINE' &&
      order.paymentStatus !== 'Paid' &&
      payment.razorpayOrderId &&
      validateRazorpayConfig().configured
    ) {
      await reconcileOrderWithRazorpay(order, payment);
    }

    res.status(200).json({
      success: true,
      order: {
        _id: order._id,
        orderNumber: order.orderNumber,
        orderStatus: order.orderStatus,
        paymentStatus: order.paymentStatus,
        total: order.total,
      },
      payment: {
        _id: payment._id,
        status: payment.status,
        gateway: payment.gateway,
        method: payment.method,
        amount: payment.amount,
        currency: payment.currency,
        razorpayOrderId: payment.razorpayOrderId,
        razorpayPaymentId: payment.razorpayPaymentId,
        refundStatus: payment.refundStatus || 'none',
        failureReason: payment.failureReason,
        paidAt: payment.paidAt,
        lastReconciledAt: payment.lastReconciledAt,
      },
    });
  } catch (error) {
    next(error);
  }
};
