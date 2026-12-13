import Razorpay from 'razorpay';
import crypto from 'crypto';
import { ENV } from '../config/env.js';

export interface RazorpayOrderResult {
  orderId: string;
  amount: number;
  currency: string;
  keyId: string;
}

export interface RazorpayConfigStatus {
  configured: boolean;
  mode: 'test' | 'live' | 'invalid';
  reason?: string;
}

/**
 * Validates Razorpay configuration without logging or exposing any credential values.
 * Enforces Test Mode (`rzp_test_`) unless explicitly running in a separate Live configuration.
 */
export const validateRazorpayConfig = (): RazorpayConfigStatus => {
  const keyId = ENV.RAZORPAY_KEY_ID?.trim();
  const keySecret = ENV.RAZORPAY_KEY_SECRET?.trim();

  if (!keyId || !keySecret) {
    return {
      configured: false,
      mode: 'invalid',
      reason: 'Razorpay credentials are not configured on the server.',
    };
  }

  if (keyId.includes('placeholder') || keySecret.includes('placeholder')) {
    return {
      configured: false,
      mode: 'invalid',
      reason: 'Razorpay credentials contain placeholder values.',
    };
  }

  if (keyId.startsWith('rzp_live_')) {
    return {
      configured: false,
      mode: 'live',
      reason: 'Live Mode credentials are blocked in Test Mode configuration.',
    };
  }

  if (!keyId.startsWith('rzp_test_')) {
    return {
      configured: false,
      mode: 'invalid',
      reason: 'Invalid Razorpay Key ID format. Expected a Test Mode key.',
    };
  }

  return {
    configured: true,
    mode: 'test',
  };
};

let cachedInstance: Razorpay | null = null;

export const getRazorpayInstance = (): Razorpay => {
  const status = validateRazorpayConfig();
  if (!status.configured) {
    const err: any = new Error(status.reason || 'Razorpay payment gateway is not properly configured.');
    err.statusCode = 503;
    throw err;
  }

  if (!cachedInstance) {
    cachedInstance = new Razorpay({
      key_id: ENV.RAZORPAY_KEY_ID.trim(),
      key_secret: ENV.RAZORPAY_KEY_SECRET.trim(),
    });
  }

  return cachedInstance;
};

/**
 * Constant-time hex string comparison to prevent timing side-channel attacks.
 */
const timingSafeHexEqual = (expectedHex: string, receivedHex: string): boolean => {
  if (!expectedHex || !receivedHex || typeof receivedHex !== 'string') {
    return false;
  }

  const normalizedReceived = receivedHex.trim().toLowerCase();
  if (!/^[a-f0-9]+$/.test(normalizedReceived)) {
    return false;
  }

  const expectedBuf = Buffer.from(expectedHex, 'utf8');
  const receivedBuf = Buffer.from(normalizedReceived, 'utf8');

  if (expectedBuf.length !== receivedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuf, receivedBuf);
};

/**
 * Creates a Razorpay order in INR using the official Razorpay Node.js SDK.
 */
export const createRazorpayOrder = async (
  amountInINR: number,
  receiptId: string,
  notes: Record<string, string> = {}
): Promise<RazorpayOrderResult> => {
  if (!Number.isFinite(amountInINR) || amountInINR <= 0) {
    const err: any = new Error('Payable amount must be greater than zero.');
    err.statusCode = 400;
    throw err;
  }

  const razorpay = getRazorpayInstance();
  const amountInPaise = Math.round(amountInINR * 100);

  const order = await razorpay.orders.create({
    amount: amountInPaise,
    currency: 'INR',
    receipt: receiptId.slice(0, 40),
    notes,
  });

  return {
    orderId: order.id,
    amount: Number(order.amount),
    currency: (order.currency || 'INR').toUpperCase(),
    keyId: ENV.RAZORPAY_KEY_ID.trim(),
  };
};

/**
 * Verifies Razorpay Checkout signature using HMAC SHA256 and constant-time comparison.
 * Payload format: `${trustedRazorpayOrderId}|${razorpayPaymentId}`
 */
export const verifyRazorpaySignature = (
  trustedRazorpayOrderId: string,
  razorpayPaymentId: string,
  signature: string
): boolean => {
  const status = validateRazorpayConfig();
  if (!status.configured) {
    return false;
  }

  if (!trustedRazorpayOrderId || !razorpayPaymentId || !signature) {
    return false;
  }

  const generatedSignature = crypto
    .createHmac('sha256', ENV.RAZORPAY_KEY_SECRET.trim())
    .update(`${trustedRazorpayOrderId}|${razorpayPaymentId}`)
    .digest('hex');

  return timingSafeHexEqual(generatedSignature, signature);
};

/**
 * Verifies Razorpay Webhook `X-Razorpay-Signature` against the raw HTTP request body
 * using the separate `RAZORPAY_WEBHOOK_SECRET`.
 */
export const verifyRazorpayWebhookSignature = (
  rawBody: Buffer | string,
  signatureHeader: string
): boolean => {
  const webhookSecret = ENV.RAZORPAY_WEBHOOK_SECRET?.trim();
  if (!webhookSecret || webhookSecret.includes('placeholder')) {
    return false;
  }

  if (!rawBody || !signatureHeader) {
    return false;
  }

  const generatedSignature = crypto
    .createHmac('sha256', webhookSecret)
    .update(rawBody)
    .digest('hex');

  return timingSafeHexEqual(generatedSignature, signatureHeader);
};

/**
 * Fetches a payment entity directly from Razorpay's server-side API.
 */
export const fetchRazorpayPayment = async (paymentId: string) => {
  const razorpay = getRazorpayInstance();
  return razorpay.payments.fetch(paymentId);
};

/**
 * Fetches all payments associated with a Razorpay order ID directly from Razorpay's API.
 */
export const fetchRazorpayOrderPayments = async (razorpayOrderId: string) => {
  const razorpay = getRazorpayInstance();
  return razorpay.orders.fetchPayments(razorpayOrderId);
};
