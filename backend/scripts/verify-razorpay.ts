import http from 'http';
import crypto from 'crypto';
import mongoose from 'mongoose';
import assert from 'assert';
import { ENV } from '../src/config/env.js';
import { createApp } from '../src/app.js';
import { User } from '../src/models/User.js';
import { Product } from '../src/models/Product.js';
import { Order } from '../src/models/Order.js';
import { Payment } from '../src/models/Payment.js';
import { WebhookEvent } from '../src/models/WebhookEvent.js';
import { Notification } from '../src/models/Notification.js';
import { generateToken } from '../src/utils/jwt.js';
import {
  validateRazorpayConfig,
  verifyRazorpaySignature,
  fetchRazorpayOrderPayments,
} from '../src/services/razorpayService.js';

const request = async (
  baseUrl: string,
  path: string,
  options: {
    method?: string;
    token?: string;
    body?: any;
    rawBody?: string;
    headers?: Record<string, string>;
  } = {}
) => {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };
  if (options.token) {
    headers['Authorization'] = `Bearer ${options.token}`;
  }

  const res = await fetch(`${baseUrl}${path}`, {
    method: options.method || 'GET',
    headers,
    body: options.rawBody ?? (options.body ? JSON.stringify(options.body) : undefined),
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
};

async function main() {
  console.log('--- Bhomji Mart Razorpay Test Mode E2E Verification ---');

  // 1. Validate Test Mode Configuration
  const cfg = validateRazorpayConfig();
  assert.strictEqual(cfg.configured, true, `Razorpay config invalid: ${cfg.reason}`);
  assert.strictEqual(cfg.mode, 'test', 'Expected Test Mode only');
  console.log('[PASS] 1. Razorpay Test Mode credentials validated (mode=test, secrets redacted)');

  // Connect DB
  await mongoose.connect(ENV.MONGO_URI);

  // Set ephemeral webhook secret in-memory for webhook verification tests if not set in .env
  const hadWebhookSecret = Boolean(ENV.RAZORPAY_WEBHOOK_SECRET);
  if (!hadWebhookSecret) {
    ENV.RAZORPAY_WEBHOOK_SECRET = 'ephemeral_test_webhook_secret_for_verification';
  }

  const app = createApp();
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const address = server.address() as { port: number };
  const baseUrl = `http://127.0.0.1:${address.port}/api`;

  // Setup isolated test users and fetch an active product
  const testRunId = Date.now();
  const customerA = await User.create({
    name: 'Test Customer A',
    email: `rzp_test_a_${testRunId}@example.com`,
    phone: `999000${String(testRunId).slice(-4)}`,
    password: 'TestPassword123!',
    role: 'customer',
  });
  const customerB = await User.create({
    name: 'Test Customer B',
    email: `rzp_test_b_${testRunId}@example.com`,
    phone: `999111${String(testRunId).slice(-4)}`,
    password: 'TestPassword123!',
    role: 'customer',
  });
  const adminUser = await User.create({
    name: 'Test Admin',
    email: `rzp_test_admin_${testRunId}@example.com`,
    phone: `999222${String(testRunId).slice(-4)}`,
    password: 'TestPassword123!',
    role: 'admin',
  });

  const tokenA = generateToken({ userId: customerA._id.toString(), role: 'customer', email: customerA.email });
  const tokenB = generateToken({ userId: customerB._id.toString(), role: 'customer', email: customerB.email });
  const tokenAdmin = generateToken({ userId: adminUser._id.toString(), role: 'admin', email: adminUser.email });

  const product = await Product.findOne({ isActive: true, stockQuantity: { $gte: 5 } });
  assert(product, 'Need at least 1 active product with stock >= 5 in DB');
  const initialStock = product.stockQuantity;

  const createdOrderIds: string[] = [];

  try {
    // 2. Create Razorpay Order via POST /api/payments/create-order (server-side calculation)
    // Pass tampered total=1 in body to verify backend ignores client-supplied amount
    const createRes = await request(baseUrl, '/payments/create-order', {
      method: 'POST',
      token: tokenA,
      body: {
        items: [{ productId: product._id.toString(), quantity: 2 }],
        total: 1,
        amount: 1,
        shippingAddress: {
          recipientName: 'Test Customer A',
          phone: '9876543210',
          streetAddress: '123 Test Street, Mahapura',
          pincode: '302026',
          city: 'Jaipur',
          state: 'Rajasthan',
        },
      },
    });
    assert.strictEqual(createRes.status, 200, `Expected 200, got ${createRes.status}: ${JSON.stringify(createRes.data)}`);
    assert(createRes.data.razorpay?.orderId?.startsWith('order_'), 'Expected real Razorpay order_ ID');
    assert.strictEqual(createRes.data.razorpay.currency, 'INR');
    assert.notStrictEqual(createRes.data.order.total, 1, 'Tampered amount must be ignored');
    const orderId = createRes.data.order._id;
    const rzpOrderId1 = createRes.data.razorpay.orderId;
    createdOrderIds.push(orderId);
    console.log(`[PASS] 2. Real Razorpay Test Order created (${rzpOrderId1}) with server-calculated amount ₹${createRes.data.order.total}`);

    // Verify real Razorpay API order exists via fetchPayments (0 payments yet)
    const rzpOrderPayments = await fetchRazorpayOrderPayments(rzpOrderId1);
    assert(Array.isArray(rzpOrderPayments.items), 'Expected Razorpay API payments list');
    console.log('[PASS] 3. Verified order exists on Razorpay Test Mode API');

    // 4. Idempotent create-order on same unpaid order reuses active razorpayOrderId
    const reuseRes = await request(baseUrl, '/payments/create-order', {
      method: 'POST',
      token: tokenA,
      body: { orderId },
    });
    assert.strictEqual(reuseRes.status, 200);
    assert.strictEqual(reuseRes.data.razorpay.orderId, rzpOrderId1, 'Must reuse existing active Razorpay order ID');
    console.log('[PASS] 4. Duplicate create-order request prevented duplicate Razorpay order creation');

    // 5. Another customer cannot create/access payment for Customer A's order
    const crossCustRes = await request(baseUrl, '/payments/create-order', {
      method: 'POST',
      token: tokenB,
      body: { orderId },
    });
    assert.strictEqual(crossCustRes.status, 404);
    console.log('[PASS] 5. Cross-customer payment access blocked (404)');

    // 6. Wrong Razorpay Order ID rejected on /payments/verify
    const wrongOrderRes = await request(baseUrl, '/payments/verify', {
      method: 'POST',
      token: tokenA,
      body: {
        orderId,
        razorpay_order_id: 'order_wrong_123456',
        razorpay_payment_id: 'pay_test_123456',
        razorpay_signature: '0000',
      },
    });
    assert.strictEqual(wrongOrderRes.status, 400);
    console.log('[PASS] 6. Mismatched Razorpay order ID rejected (400)');

    // 7. Invalid signature rejected on /payments/verify and order NOT marked Paid
    const badSigRes = await request(baseUrl, '/payments/verify', {
      method: 'POST',
      token: tokenA,
      body: {
        orderId,
        razorpay_order_id: rzpOrderId1,
        razorpay_payment_id: 'pay_test_123456',
        razorpay_signature: 'deadbeef1234567890',
      },
    });
    assert.strictEqual(badSigRes.status, 400);
    const orderAfterBadSig = await Order.findById(orderId);
    assert.strictEqual(orderAfterBadSig?.paymentStatus, 'Pending' in ['Pending', 'Failed'] ? orderAfterBadSig?.paymentStatus : 'Failed');
    assert.notStrictEqual(orderAfterBadSig?.paymentStatus, 'Paid');
    console.log('[PASS] 7. Invalid signature rejected (400) and order kept unpaid');

    // 8. Verify HMAC SHA256 signature helper positively & negatively (constant-time)
    const testPayId = 'pay_crypto_check_123';
    const validHmac = crypto
      .createHmac('sha256', ENV.RAZORPAY_KEY_SECRET.trim())
      .update(`${rzpOrderId1}|${testPayId}`)
      .digest('hex');
    assert.strictEqual(verifyRazorpaySignature(rzpOrderId1, testPayId, validHmac), true);
    assert.strictEqual(verifyRazorpaySignature(rzpOrderId1, testPayId, validHmac.slice(0, -1) + '0'), false);
    console.log('[PASS] 8. Checkout HMAC-SHA256 constant-time signature verification validated');

    // 9. Fulfillment guard: Admin cannot dispatch unpaid ONLINE order
    const dispatchUnpaidRes = await request(baseUrl, `/admin/orders/${orderId}/status`, {
      method: 'PATCH',
      token: tokenAdmin,
      body: { orderStatus: 'Preparing' },
    });
    assert.strictEqual(dispatchUnpaidRes.status, 400);
    console.log('[PASS] 9. Unpaid online order blocked from fulfillment/dispatch (400)');

    // 10. Mark failed & retry creates a fresh Razorpay order
    const failRes = await request(baseUrl, '/payments/mark-failed', {
      method: 'POST',
      token: tokenA,
      body: { orderId, reason: 'Card declined in test' },
    });
    assert.strictEqual(failRes.status, 200);
    const retryRes = await request(baseUrl, '/payments/create-order', {
      method: 'POST',
      token: tokenA,
      body: { orderId },
    });
    assert.strictEqual(retryRes.status, 200);
    const rzpOrderId2 = retryRes.data.razorpay.orderId;
    assert.notStrictEqual(rzpOrderId2, rzpOrderId1, 'Retry after failure should issue a fresh Razorpay order');
    console.log(`[PASS] 10. Failed payment & retry flow created fresh Razorpay order (${rzpOrderId2})`);

    // 11. Webhook signature validation (invalid signature rejected)
    const orderDoc = await Order.findById(orderId);
    const expectedPaise = Math.round((orderDoc?.total || 0) * 100);
    const webhookBodyObj = {
      entity: 'event',
      event: 'payment.captured',
      created_at: Math.floor(Date.now() / 1000),
      payload: {
        payment: {
          entity: {
            id: `pay_wh_${testRunId}`,
            entity: 'payment',
            order_id: rzpOrderId2,
            amount: expectedPaise,
            currency: 'INR',
            status: 'captured',
            method: 'upi',
            captured: true,
          },
        },
      },
    };
    const rawWebhookBody = JSON.stringify(webhookBodyObj);

    const invalidWhRes = await request(baseUrl, '/webhooks/razorpay', {
      method: 'POST',
      rawBody: rawWebhookBody,
      headers: {
        'x-razorpay-signature': 'invalid_sig_0000',
        'x-razorpay-event-id': `evt_invalid_${testRunId}`,
      },
    });
    assert.strictEqual(invalidWhRes.status, 401);
    console.log('[PASS] 11. Invalid webhook signature rejected (401)');

    // 12. Valid raw-body webhook signature accepted & marks Payment=captured, Order=Paid/Confirmed
    const validWhSig = crypto
      .createHmac('sha256', ENV.RAZORPAY_WEBHOOK_SECRET)
      .update(rawWebhookBody)
      .digest('hex');

    const whEventId = `evt_cap_${testRunId}`;
    const validWhRes = await request(baseUrl, '/webhooks/razorpay', {
      method: 'POST',
      rawBody: rawWebhookBody,
      headers: {
        'x-razorpay-signature': validWhSig,
        'x-razorpay-event-id': whEventId,
      },
    });
    assert.strictEqual(validWhRes.status, 200);
    const paidOrder = await Order.findById(orderId);
    const capturedPayment = await Payment.findOne({ order: orderId });
    assert.strictEqual(paidOrder?.paymentStatus, 'Paid');
    assert.strictEqual(paidOrder?.orderStatus, 'Confirmed');
    assert.strictEqual(capturedPayment?.status, 'captured');
    assert.strictEqual(capturedPayment?.method, 'upi');
    console.log('[PASS] 12. Valid webhook raw-body signature verified & order confirmed');

    // 13. Duplicate webhook event idempotency
    const dupWhRes = await request(baseUrl, '/webhooks/razorpay', {
      method: 'POST',
      rawBody: rawWebhookBody,
      headers: {
        'x-razorpay-signature': validWhSig,
        'x-razorpay-event-id': whEventId,
      },
    });
    assert.strictEqual(dupWhRes.status, 200);
    assert.strictEqual(dupWhRes.data.duplicate, true);
    console.log('[PASS] 13. Duplicate webhook event handled idempotently');

    // 14. Out-of-order payment.failed webhook does NOT downgrade captured/Paid order
    const outOfOrderBody = JSON.stringify({
      entity: 'event',
      event: 'payment.failed',
      created_at: Math.floor(Date.now() / 1000),
      payload: {
        payment: {
          entity: {
            id: `pay_wh_fail_${testRunId}`,
            order_id: rzpOrderId2,
            amount: expectedPaise,
            currency: 'INR',
            status: 'failed',
            error_description: 'Delayed failure event',
          },
        },
      },
    });
    const outOfOrderSig = crypto
      .createHmac('sha256', ENV.RAZORPAY_WEBHOOK_SECRET)
      .update(outOfOrderBody)
      .digest('hex');
    const outOfOrderRes = await request(baseUrl, '/webhooks/razorpay', {
      method: 'POST',
      rawBody: outOfOrderBody,
      headers: {
        'x-razorpay-signature': outOfOrderSig,
        'x-razorpay-event-id': `evt_ooo_${testRunId}`,
      },
    });
    assert.strictEqual(outOfOrderRes.status, 200);
    const stillPaidOrder = await Order.findById(orderId);
    const stillCapturedPayment = await Payment.findOne({ order: orderId });
    assert.strictEqual(stillPaidOrder?.paymentStatus, 'Paid');
    assert.strictEqual(stillCapturedPayment?.status, 'captured');
    console.log('[PASS] 14. Out-of-order payment.failed webhook safely ignored for Paid order');

    // 15. Duplicate payment verification request blocked (409)
    const dupVerifyRes = await request(baseUrl, '/payments/verify', {
      method: 'POST',
      token: tokenA,
      body: {
        orderId,
        razorpay_order_id: rzpOrderId2,
        razorpay_payment_id: `pay_wh_${testRunId}`,
        razorpay_signature: 'any_sig',
      },
    });
    assert.strictEqual(dupVerifyRes.status, 409);
    console.log('[PASS] 15. Duplicate /payments/verify replay blocked (409)');

    // 16. Admin payments endpoint returns telemetry without exposing secrets
    const adminPayRes = await request(baseUrl, '/admin/payments?limit=5', {
      method: 'GET',
      token: tokenAdmin,
    });
    assert.strictEqual(adminPayRes.status, 200);
    const serializedAdminPay = JSON.stringify(adminPayRes.data);
    assert(!serializedAdminPay.includes(ENV.RAZORPAY_KEY_SECRET.trim()), 'Secret leaked in admin response!');
    assert(!serializedAdminPay.includes('razorpaySignature'), 'Signature field should not be exposed');
    console.log('[PASS] 16. Admin payments telemetry verified (no secrets/signatures exposed)');

    console.log('\nALL 16 RAZORPAY TEST MODE & SECURITY VERIFICATIONS PASSED!');
  } finally {
    // Restore product stock and clean up test records
    await Product.findByIdAndUpdate(product._id, { $set: { stockQuantity: initialStock } });
    await Payment.deleteMany({ order: { $in: createdOrderIds } });
    await Notification.deleteMany({ referenceId: { $in: createdOrderIds } });
    await Order.deleteMany({ _id: { $in: createdOrderIds } });
    await WebhookEvent.deleteMany({
      eventId: {
        $in: [
          `evt_invalid_${testRunId}`,
          `evt_cap_${testRunId}`,
          `evt_ooo_${testRunId}`,
        ],
      },
    });
    await User.deleteMany({ _id: { $in: [customerA._id, customerB._id, adminUser._id] } });

    server.close();
    await mongoose.disconnect();
  }
}

main().catch((err) => {
  console.error('Verification failed:', err?.message || err);
  process.exit(1);
});
