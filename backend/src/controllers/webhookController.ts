import { Request, Response } from 'express';
import { Order } from '../models/Order.js';
import { Payment } from '../models/Payment.js';
import { WebhookEvent } from '../models/WebhookEvent.js';
import { verifyRazorpayWebhookSignature } from '../services/razorpayService.js';
import {
  finalizeCapturedPayment,
  sanitizeRazorpayEntity,
} from './paymentController.js';
import { ENV } from '../config/env.js';

const SUPPORTED_EVENTS = new Set([
  'payment.authorized',
  'payment.captured',
  'payment.failed',
  'order.paid',
]);

/**
 * POST /api/webhooks/razorpay
 * Must receive raw Buffer body before express.json() parses the request.
 */
export const handleRazorpayWebhook = async (
  req: Request,
  res: Response
): Promise<void> => {
  const webhookSecret = ENV.RAZORPAY_WEBHOOK_SECRET?.trim();
  if (!webhookSecret || webhookSecret.includes('placeholder')) {
    res.status(503).json({
      success: false,
      message: 'Razorpay webhook secret is not configured on the server.',
    });
    return;
  }

  const signature = req.headers['x-razorpay-signature'];
  const rawBody = req.body;

  if (!Buffer.isBuffer(rawBody) || typeof signature !== 'string' || !signature) {
    res.status(400).json({
      success: false,
      message: 'Invalid webhook request body or missing X-Razorpay-Signature header.',
    });
    return;
  }

  const isSignatureValid = verifyRazorpayWebhookSignature(rawBody, signature);
  if (!isSignatureValid) {
    res.status(401).json({
      success: false,
      message: 'Invalid Razorpay webhook signature.',
    });
    return;
  }

  let payload: any;
  try {
    payload = JSON.parse(rawBody.toString('utf8'));
  } catch {
    res.status(400).json({
      success: false,
      message: 'Malformed JSON in webhook payload.',
    });
    return;
  }

  const eventName: string = payload?.event || '';
  const paymentEntity = payload?.payload?.payment?.entity;
  const orderEntity = payload?.payload?.order?.entity;

  const razorpayOrderId: string | undefined =
    paymentEntity?.order_id || orderEntity?.id;
  const razorpayPaymentId: string | undefined = paymentEntity?.id;

  const headerEventId = req.headers['x-razorpay-event-id'];
  const eventId =
    typeof headerEventId === 'string' && headerEventId.trim()
      ? headerEventId.trim()
      : `${eventName}:${razorpayPaymentId || razorpayOrderId || 'unknown'}:${payload?.created_at || ''}`;

  // Durable idempotency guard: persist event record BEFORE processing
  let webhookDoc;
  try {
    webhookDoc = await WebhookEvent.create({
      eventId,
      event: eventName,
      razorpayOrderId,
      razorpayPaymentId,
      status: 'processing',
      payloadSummary: {
        event: eventName,
        razorpayOrderId,
        razorpayPaymentId,
        paymentStatus: paymentEntity?.status,
        orderStatus: orderEntity?.status,
      },
    });
  } catch (err: any) {
    // Duplicate eventId (MongoDB E11000) -> acknowledge idempotently without re-processing
    if (err?.code === 11000) {
      res.status(200).json({
        success: true,
        duplicate: true,
        message: 'Webhook event already processed.',
      });
      return;
    }
    // Fail loudly if durable event persistence fails so Razorpay retries
    res.status(500).json({
      success: false,
      message: 'Failed to persist webhook event.',
    });
    return;
  }

  try {
    if (!SUPPORTED_EVENTS.has(eventName) || !razorpayOrderId) {
      webhookDoc.status = 'ignored';
      webhookDoc.processedAt = new Date();
      await webhookDoc.save();
      res.status(200).json({ success: true, ignored: true });
      return;
    }

    const payment = await Payment.findOne({ razorpayOrderId });
    if (!payment) {
      webhookDoc.status = 'ignored';
      webhookDoc.processedAt = new Date();
      await webhookDoc.save();
      res.status(200).json({ success: true, ignored: true, reason: 'Payment record not found' });
      return;
    }

    const order = await Order.findById(payment.order);
    if (!order) {
      webhookDoc.status = 'ignored';
      webhookDoc.processedAt = new Date();
      await webhookDoc.save();
      res.status(200).json({ success: true, ignored: true, reason: 'Order record not found' });
      return;
    }

    const expectedPaise = Math.round(order.total * 100);

    if (eventName === 'payment.captured' || eventName === 'order.paid') {
      const entity = paymentEntity || {
        id: razorpayPaymentId || payment.razorpayPaymentId,
        order_id: razorpayOrderId,
        amount: orderEntity?.amount_paid ?? orderEntity?.amount,
        currency: orderEntity?.currency || 'INR',
        status: 'captured',
      };

      const entityAmount = Number(entity.amount);
      const entityCurrency = String(entity.currency || 'INR').toUpperCase();

      if (entityCurrency === 'INR' && entityAmount === expectedPaise) {
        await finalizeCapturedPayment(order, payment, entity);
      }
    } else if (eventName === 'payment.authorized' && paymentEntity) {
      // Out-of-order safety: never downgrade a captured/paid payment back to authorized
      if (
        payment.status !== 'captured' &&
        payment.status !== 'Successful' &&
        order.paymentStatus !== 'Paid'
      ) {
        payment.status = 'authorized';
        payment.razorpayPaymentId = paymentEntity.id || payment.razorpayPaymentId;
        payment.method = paymentEntity.method || payment.method;
        payment.lastReconciledAt = new Date();
        payment.rawResponse = sanitizeRazorpayEntity(paymentEntity);
        await payment.save();
      }
    } else if (eventName === 'payment.failed' && paymentEntity) {
      // Out-of-order safety: never mark an already Paid/captured order as failed
      if (
        payment.status !== 'captured' &&
        payment.status !== 'Successful' &&
        order.paymentStatus !== 'Paid'
      ) {
        payment.status = 'failed';
        payment.razorpayPaymentId = paymentEntity.id || payment.razorpayPaymentId;
        payment.method = paymentEntity.method || payment.method;
        payment.failureReason =
          paymentEntity.error_description || 'Payment failed at Razorpay';
        payment.lastReconciledAt = new Date();
        payment.rawResponse = sanitizeRazorpayEntity(paymentEntity);
        await payment.save();

        order.paymentStatus = 'Failed';
        await order.save();
      }
    }

    webhookDoc.status = 'processed';
    webhookDoc.processedAt = new Date();
    await webhookDoc.save();

    res.status(200).json({ success: true, event: eventName });
  } catch (err) {
    // Rollback processing record if handling crashed so Razorpay can retry cleanly
    await WebhookEvent.deleteOne({ _id: webhookDoc._id }).catch(() => {});
    res.status(500).json({
      success: false,
      message: 'Failed to process Razorpay webhook event.',
    });
  }
};
