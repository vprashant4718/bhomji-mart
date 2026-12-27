import { Request, Response, NextFunction } from 'express';
import { Order, IOrder, OrderStatus, IShippingAddressSnapshot } from '../models/Order.js';
import { Address } from '../models/Address.js';
import { Notification } from '../models/Notification.js';
import { Payment } from '../models/Payment.js';
import { Promotion } from '../models/Promotion.js';
import { validateAndApplyCoupon, redeemCouponAtomically, rollbackCouponRedemption } from '../services/promotionService.js';
import {
  getStoreSettings,
  generateOrderNumber,
  validateAndCalculateCart,
  decrementProductStock,
  restoreProductStock,
} from '../services/orderService.js';
import { createRazorpayOrder, validateRazorpayConfig } from '../services/razorpayService.js';
import { emitToAdmins, emitToUser } from '../services/socketService.js';

// Public: Validate delivery pincode
export const validatePincode = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { pincode } = req.body;
    const settings = await getStoreSettings();

    const isServiceable = settings.serviceablePincodes.includes(pincode);

    res.status(200).json({
      success: true,
      pincode,
      isServiceable,
      message: isServiceable
        ? `We deliver to ${pincode}!`
        : `Sorry, we do not deliver to pincode ${pincode} yet.`,
    });
  } catch (error) {
    next(error);
  }
};

// Customer / Guest: Get checkout summary & delivery calculation
export const getCheckoutSummary = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { items, pincode, couponCode } = req.body;
    const settings = await getStoreSettings();

    // 1. Verify and calculate cart
    const cart = await validateAndCalculateCart(items);

    // 2. Check pincode serviceability if provided
    let isPincodeServiceable = true;
    if (pincode) {
      isPincodeServiceable = settings.serviceablePincodes.includes(pincode);
    }

    // 3. Optional coupon calculation
    let discountAmount = 0;
    let couponDetails: any = null;
    let couponError: string | null = null;

    if (couponCode) {
      try {
        const cRes = await validateAndApplyCoupon(couponCode, cart.subtotal);
        discountAmount = cRes.discountAmount;
        couponDetails = {
          code: cRes.coupon.code,
          title: cRes.coupon.title,
          discountAmount: cRes.discountAmount,
          discountType: cRes.coupon.discountType,
          discountValue: cRes.coupon.discountValue,
          message: cRes.message,
        };
      } catch (err: any) {
        couponError = err.message || 'Invalid coupon';
      }
    }

    // 4. Delivery Fee calculation
    let deliveryFee = settings.deliveryCharge;
    const effectiveSubtotal = Math.max(0, cart.subtotal - discountAmount);
    if (cart.subtotal >= settings.freeDeliveryThreshold) {
      deliveryFee = 0; // Free delivery threshold achieved
    }

    const total = effectiveSubtotal + deliveryFee;
    const isMinOrderMet = cart.subtotal >= settings.minimumOrderValue;

    res.status(200).json({
      success: true,
      summary: {
        itemCount: cart.items.length,
        subtotal: cart.subtotal,
        discountAmount,
        coupon: couponDetails,
        couponError,
        deliveryFee,
        total,
        minimumOrderValue: settings.minimumOrderValue,
        freeDeliveryThreshold: settings.freeDeliveryThreshold,
        isMinOrderMet,
        isPincodeServiceable,
        serviceablePincodes: settings.serviceablePincodes,
      },
      items: cart.items,
    });
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message || 'Error calculating checkout summary',
    });
  }
};

// Customer: Place a new order
export const createOrder = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { items, addressId, shippingAddress, paymentMethod, notes, couponCode } = req.body;
    const userId = req.user?._id;

    const settings = await getStoreSettings();

    // 1. Resolve Shipping Address
    let finalAddress: IShippingAddressSnapshot;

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
        message: 'Please provide either addressId or shippingAddress',
      });
      return;
    }

    // 2. Validate Pincode
    if (!settings.serviceablePincodes.includes(finalAddress.pincode)) {
      res.status(400).json({
        success: false,
        message: `Delivery is not available in pincode ${finalAddress.pincode}`,
      });
      return;
    }

    // 3. Validate Cart & calculate pricing
    const cart = await validateAndCalculateCart(items);

    if (cart.subtotal < settings.minimumOrderValue) {
      res.status(400).json({
        success: false,
        message: `Minimum order amount is ₹${settings.minimumOrderValue}. Current subtotal: ₹${cart.subtotal}`,
      });
      return;
    }

    // 4. Validate and atomically redeem coupon if provided
    let discountAmount = 0;
    let appliedCouponCode: string | undefined = undefined;
    let redeemedCouponId: any = null;

    if (couponCode) {
      try {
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
      } catch (cErr: any) {
        res.status(400).json({
          success: false,
          message: cErr.message || 'Invalid coupon applied',
        });
        return;
      }
    }

    // 5. Calculate Delivery Fee & final total
    const deliveryFee =
      cart.subtotal >= settings.freeDeliveryThreshold ? 0 : settings.deliveryCharge;
    const effectiveSubtotal = Math.max(0, cart.subtotal - discountAmount);
    const total = effectiveSubtotal + deliveryFee;

    // 5b. Validate Razorpay configuration before reserving inventory for ONLINE orders
    if (paymentMethod === 'ONLINE') {
      const rzpConfig = validateRazorpayConfig();
      if (!rzpConfig.configured) {
        res.status(503).json({
          success: false,
          message: rzpConfig.reason || 'Online payment gateway is currently unavailable.',
        });
        return;
      }
    }

    // 6. Decrement Stock atomically
    await decrementProductStock(cart.items);

    // 7. Generate unique order number
    const orderNumber = generateOrderNumber();

    // 8. Save Order
    const order = await Order.create({
      orderNumber,
      customer: userId,
      items: cart.items,
      subtotal: cart.subtotal,
      discountAmount,
      couponCode: appliedCouponCode,
      deliveryFee,
      total,
      orderStatus: 'Pending',
      paymentMethod,
      paymentStatus: 'Pending',
      shippingAddress: finalAddress,
      notes,
    });

    // 8b. Handle Razorpay initiation if ONLINE
    let razorpayDetails = null;
    if (paymentMethod === 'ONLINE') {
      try {
        const rzpOrder = await createRazorpayOrder(total, orderNumber, {
          internalOrderId: order._id.toString(),
          orderNumber,
          customerId: String(userId),
        });
        razorpayDetails = rzpOrder;

        // Save Initial Payment Log
        await Payment.create({
          order: order._id,
          customer: userId,
          amount: total,
          currency: 'INR',
          gateway: 'Razorpay',
          razorpayOrderId: rzpOrder.orderId,
          status: 'created',
        });
      } catch (rzpErr: any) {
        // Rollback reserved stock, coupon redemption, and remove orphaned order if Razorpay order creation fails
        await restoreProductStock(cart.items);
        await rollbackCouponRedemption(redeemedCouponId);
        await Order.findByIdAndDelete(order._id);
        throw new Error(rzpErr.message || 'Unable to initiate Razorpay payment');
      }
    } else {
      // Save COD Payment Log
      await Payment.create({
        order: order._id,
        customer: userId,
        amount: total,
        currency: 'INR',
        gateway: 'COD',
        method: 'cod',
        status: 'pending',
      });

      // Notify Admin immediately for COD orders
      const adminNotif = await Notification.create({
        type: 'NEW_ORDER',
        title: 'New Order Received',
        message: `Order #${orderNumber} placed for ₹${total} (COD)`,
        referenceId: order._id.toString(),
        isRead: false,
      });

      emitToAdmins('order:new', {
        orderId: order._id.toString(),
        orderNumber,
        total,
        paymentMethod,
        orderStatus: order.orderStatus,
        paymentStatus: order.paymentStatus,
      });
      emitToAdmins('notification:new', { notification: adminNotif });
    }

    res.status(201).json({
      success: true,
      message: 'Order created successfully',
      order,
      razorpay: razorpayDetails,
    });
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message || 'Failed to place order',
    });
  }
};

// Customer: My order history
export const getMyOrders = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { page, limit } = req.query;
    const query = { customer: req.user?._id };

    if (page !== undefined || limit !== undefined) {
      const pageNum = Math.max(1, parseInt(String(page), 10) || 1);
      const limitNum = Math.min(100, Math.max(1, parseInt(String(limit), 10) || 10));
      const skip = (pageNum - 1) * limitNum;

      const [orders, total] = await Promise.all([
        Order.find(query).sort({ createdAt: -1 }).skip(skip).limit(limitNum),
        Order.countDocuments(query),
      ]);

      res.status(200).json({
        success: true,
        count: orders.length,
        orders,
        pagination: {
          total,
          page: pageNum,
          limit: limitNum,
          pages: Math.ceil(total / limitNum) || 1,
        },
      });
      return;
    }

    const orders = await Order.find(query).sort({ createdAt: -1 });
    res.status(200).json({
      success: true,
      count: orders.length,
      orders,
      pagination: {
        total: orders.length,
        page: 1,
        limit: orders.length,
        pages: 1,
      },
    });
  } catch (error) {
    next(error);
  }
};

// Customer & Admin: Single order detail with tracking
export const getOrderById = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;

    const order = await Order.findById(id).populate('customer', 'name email phone');

    if (!order) {
      res.status(404).json({
        success: false,
        message: 'Order not found',
      });
      return;
    }

    // Customer can only view their own order; Admin can view any order
    const orderCustomerId = (order.customer as any)?._id?.toString() || order.customer?.toString();
    if (
      req.user?.role !== 'admin' &&
      (!orderCustomerId || orderCustomerId !== req.user?._id?.toString())
    ) {
      res.status(403).json({
        success: false,
        message: 'Access denied to this order',
      });
      return;
    }

    // Fetch related payment if exists (never expose signature or raw gateway payload)
    const payment = await Payment.findOne({ order: order._id }).select(
      '-razorpaySignature -rawResponse'
    );

    res.status(200).json({
      success: true,
      order,
      payment,
    });
  } catch (error) {
    next(error);
  }
};

// Customer: Cancel eligible order (only allowed if Pending or Confirmed)
export const cancelCustomerOrder = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    const order = await Order.findOne({
      _id: id,
      customer: req.user?._id,
    });

    if (!order) {
      res.status(404).json({
        success: false,
        message: 'Order not found',
      });
      return;
    }

    if (order.orderStatus === 'Cancelled') {
      res.status(400).json({
        success: false,
        message: 'Order is already cancelled',
      });
      return;
    }

    if (!['Pending', 'Confirmed'].includes(order.orderStatus)) {
      res.status(400).json({
        success: false,
        message: `Order cannot be cancelled because it is already ${order.orderStatus.toLowerCase()}. Please contact customer support.`,
      });
      return;
    }

    await restoreProductStock(order.items);

    order.orderStatus = 'Cancelled';
    order.cancelReason = reason || 'Cancelled by customer';
    await order.save();

    const cancelNotif = await Notification.create({
      recipient: req.user?._id,
      type: 'ORDER_CANCELLED',
      title: `Order #${order.orderNumber} Cancelled`,
      message: `Your grocery order #${order.orderNumber} has been successfully cancelled.`,
      referenceId: order._id.toString(),
      isRead: false,
    });

    emitToUser(req.user?._id?.toString(), 'order:status_updated', {
      orderId: order._id.toString(),
      orderNumber: order.orderNumber,
      orderStatus: order.orderStatus,
      paymentStatus: order.paymentStatus,
      cancelReason: order.cancelReason,
    });
    emitToUser(req.user?._id?.toString(), 'notification:new', { notification: cancelNotif });
    emitToAdmins('order:updated', {
      orderId: order._id.toString(),
      orderNumber: order.orderNumber,
      orderStatus: order.orderStatus,
      paymentStatus: order.paymentStatus,
    });

    res.status(200).json({
      success: true,
      message: 'Order cancelled successfully',
      order,
    });
  } catch (error) {
    next(error);
  }
};

// Admin: Get all orders with status filter & pagination
export const getAdminOrders = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { status, paymentStatus, search, page = '1', limit = '50' } = req.query;

    const query: Record<string, any> = {};

    if (status) {
      query.orderStatus = status;
    }

    if (paymentStatus) {
      query.paymentStatus = paymentStatus;
    }

    if (search) {
      const escaped = String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      query.$or = [
        { orderNumber: { $regex: escaped, $options: 'i' } },
        { 'shippingAddress.recipientName': { $regex: escaped, $options: 'i' } },
        { 'shippingAddress.phone': { $regex: escaped, $options: 'i' } },
      ];
    }

    const pageNum = Math.max(1, parseInt(String(page), 10) || 1);
    const limitNum = Math.min(200, Math.max(1, parseInt(String(limit), 10) || 50));
    const skip = (pageNum - 1) * limitNum;

    // Fetch filtered paginated orders, total count, and global status metrics in parallel
    const [orders, total, statusAggregation] = await Promise.all([
      Order.find(query)
        .populate('customer', 'name email phone')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      Order.countDocuments(query),
      Order.aggregate([
        {
          $group: {
            _id: '$orderStatus',
            count: { $sum: 1 },
            totalAmount: { $sum: '$total' },
          },
        },
      ]),
    ]);

    const statusCounts: Record<string, { count: number; totalAmount: number }> = {
      All: { count: 0, totalAmount: 0 },
      Pending: { count: 0, totalAmount: 0 },
      Confirmed: { count: 0, totalAmount: 0 },
      Preparing: { count: 0, totalAmount: 0 },
      'Out for Delivery': { count: 0, totalAmount: 0 },
      Delivered: { count: 0, totalAmount: 0 },
      Cancelled: { count: 0, totalAmount: 0 },
    };

    let totalAllCount = 0;
    let totalAllAmount = 0;

    for (const item of statusAggregation) {
      if (item._id && statusCounts[item._id] !== undefined) {
        statusCounts[item._id].count = item.count;
        statusCounts[item._id].totalAmount = item.totalAmount;
      }
      totalAllCount += item.count;
      totalAllAmount += item.totalAmount;
    }

    statusCounts['All'] = {
      count: totalAllCount,
      totalAmount: totalAllAmount,
    };

    res.status(200).json({
      success: true,
      orders,
      statusCounts,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        pages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    next(error);
  }
};

// Admin: Update order status workflow
export const updateOrderStatus = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    const { orderStatus, cancelReason } = req.body as {
      orderStatus: OrderStatus;
      cancelReason?: string;
    };

    const order = await Order.findById(id);

    if (!order) {
      res.status(404).json({
        success: false,
        message: 'Order not found',
      });
      return;
    }

    // Enforce payment confirmation before fulfillment/dispatch for ONLINE orders
    if (
      order.paymentMethod === 'ONLINE' &&
      order.paymentStatus !== 'Paid' &&
      ['Preparing', 'Out for Delivery', 'Delivered'].includes(orderStatus)
    ) {
      res.status(400).json({
        success: false,
        message: 'Cannot dispatch or fulfill an online order before payment is verified and Paid.',
      });
      return;
    }

    // If order is transitioned to Cancelled and wasn't already cancelled, restore product stock
    if (orderStatus === 'Cancelled' && order.orderStatus !== 'Cancelled') {
      await restoreProductStock(order.items);
      order.cancelReason = cancelReason || 'Cancelled by store';
    }

    // If marked Delivered on COD, update payment status to Paid / captured
    if (orderStatus === 'Delivered' && order.paymentMethod === 'COD') {
      order.paymentStatus = 'Paid';
      await Payment.findOneAndUpdate(
        { order: order._id },
        { $set: { status: 'captured', method: 'cod', paidAt: new Date() } }
      );
    }

    order.orderStatus = orderStatus;
    await order.save();

    if (order.customer) {
      const custNotif = await Notification.create({
        recipient: order.customer,
        type: orderStatus === 'Cancelled' ? 'ORDER_CANCELLED' : 'ORDER_STATUS',
        title: `Order #${order.orderNumber} ${orderStatus}`,
        message: `Your Bhomji Mart order #${order.orderNumber} is now "${orderStatus}".`,
        referenceId: order._id.toString(),
        isRead: false,
      });

      emitToUser(order.customer.toString(), 'order:status_updated', {
        orderId: order._id.toString(),
        orderNumber: order.orderNumber,
        orderStatus: order.orderStatus,
        paymentStatus: order.paymentStatus,
        cancelReason: order.cancelReason,
      });
      emitToUser(order.customer.toString(), 'notification:new', { notification: custNotif });
    }

    emitToAdmins('order:updated', {
      orderId: order._id.toString(),
      orderNumber: order.orderNumber,
      orderStatus: order.orderStatus,
      paymentStatus: order.paymentStatus,
    });

    res.status(200).json({
      success: true,
      message: `Order status updated to "${orderStatus}"`,
      order,
    });
  } catch (error) {
    next(error);
  }
};
