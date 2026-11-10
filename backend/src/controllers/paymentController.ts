import { Request, Response, NextFunction } from 'express';
import { Order } from '../models/Order.js';
import { Payment } from '../models/Payment.js';
import {
  createRazorpayOrder,
  verifyRazorpaySignature,
} from '../services/razorpayService.js';

// Customer: Initialize / Retry Razorpay Order
export const createRazorpayOrderEndpoint = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { orderId } = req.body;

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

    if (order.paymentStatus === 'Paid') {
      res.status(400).json({
        success: false,
        message: 'Order has already been paid',
      });
      return;
    }

    const rzpOrder = await createRazorpayOrder(order.total, order.orderNumber);

    await Payment.findOneAndUpdate(
      { order: order._id },
      {
        amount: order.total,
        gateway: 'Razorpay',
        razorpayOrderId: rzpOrder.orderId,
        status: 'Pending',
      },
      { upsert: true, new: true }
    );

    res.status(200).json({
      success: true,
      razorpay: rzpOrder,
      order: {
        id: order._id,
        orderNumber: order.orderNumber,
        total: order.total,
      },
    });
  } catch (error) {
    next(error);
  }
};

// Customer: Verify Razorpay Payment Signature
export const verifyRazorpayPaymentEndpoint = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature } = req.body;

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

    // Verify cryptographic signature
    const isValid = verifyRazorpaySignature(
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature
    );

    if (!isValid) {
      await Payment.findOneAndUpdate(
        { order: order._id },
        {
          status: 'Failed',
          rawResponse: { razorpayOrderId, razorpayPaymentId, razorpaySignature },
        }
      );

      res.status(400).json({
        success: false,
        message: 'Payment verification failed. Invalid signature.',
      });
      return;
    }

    // Update Payment record
    await Payment.findOneAndUpdate(
      { order: order._id },
      {
        status: 'Successful',
        razorpayOrderId,
        razorpayPaymentId,
        razorpaySignature,
        rawResponse: req.body,
      },
      { upsert: true }
    );

    // Update Order to Confirmed and Paid
    order.paymentStatus = 'Paid';
    if (order.orderStatus === 'Pending') {
      order.orderStatus = 'Confirmed';
    }
    await order.save();

    res.status(200).json({
      success: true,
      message: 'Payment verified and order confirmed successfully',
      order,
    });
  } catch (error) {
    next(error);
  }
};
