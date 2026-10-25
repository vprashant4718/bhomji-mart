import Razorpay from 'razorpay';
import crypto from 'crypto';
import { ENV } from '../config/env.js';

let razorpayInstance: Razorpay | null = null;

if (
  ENV.RAZORPAY_KEY_ID &&
  ENV.RAZORPAY_KEY_SECRET &&
  !ENV.RAZORPAY_KEY_ID.includes('placeholder')
) {
  razorpayInstance = new Razorpay({
    key_id: ENV.RAZORPAY_KEY_ID,
    key_secret: ENV.RAZORPAY_KEY_SECRET,
  });
}

export interface RazorpayOrderResult {
  orderId: string;
  amount: number;
  currency: string;
  keyId: string;
  isMock: boolean;
}

export const createRazorpayOrder = async (
  amountInINR: number,
  receiptId: string
): Promise<RazorpayOrderResult> => {
  const amountInPaise = Math.round(amountInINR * 100);

  if (razorpayInstance) {
    const order = await razorpayInstance.orders.create({
      amount: amountInPaise,
      currency: 'INR',
      receipt: receiptId,
      payment_capture: true,
    });
    return {
      orderId: order.id,
      amount: amountInPaise,
      currency: order.currency || 'INR',
      keyId: ENV.RAZORPAY_KEY_ID,
      isMock: false,
    };
  }

  // Fallback for development/testing when live test keys are not yet configured
  const mockOrderId = `order_mock_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}`;
  return {
    orderId: mockOrderId,
    amount: amountInPaise,
    currency: 'INR',
    keyId: ENV.RAZORPAY_KEY_ID || 'rzp_test_mockKey123',
    isMock: true,
  };
};

export const verifyRazorpaySignature = (
  razorpayOrderId: string,
  razorpayPaymentId: string,
  signature: string
): boolean => {
  if (!signature) return false;

  // In mock / test development mode
  if (razorpayOrderId.startsWith('order_mock_')) {
    return true;
  }

  if (!ENV.RAZORPAY_KEY_SECRET || ENV.RAZORPAY_KEY_SECRET.includes('placeholder')) {
    return true;
  }

  const generatedSignature = crypto
    .createHmac('sha256', ENV.RAZORPAY_KEY_SECRET)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest('hex');

  return generatedSignature === signature;
};
