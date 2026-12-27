import http from 'http';
import assert from 'assert';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import { ENV } from '../src/config/env.js';
import { createApp, isOriginAllowed } from '../src/app.js';
import { User } from '../src/models/User.js';
import { Product } from '../src/models/Product.js';
import { Promotion } from '../src/models/Promotion.js';
import { generateToken, verifyToken } from '../src/utils/jwt.js';
import { escapeRegex, stripDangerousKeys, escapeHtml } from '../src/utils/sanitize.js';
import { redeemCouponAtomically, rollbackCouponRedemption } from '../src/services/promotionService.js';

async function main() {
  console.log('--- Bhomji Mart Security Hardening Regression Suite ---');
  await mongoose.connect(ENV.MONGO_URI);

  const app = createApp();
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const { port } = server.address() as { port: number };
  const baseUrl = `http://127.0.0.1:${port}/api`;

  const runId = Date.now();
  const customer = await User.create({
    name: 'SecTest Customer',
    email: `sec_cust_${runId}@example.com`,
    phone: `988000${String(runId).slice(-4)}`,
    password: 'StrongPassword123!',
    role: 'customer',
  });
  const admin = await User.create({
    name: 'SecTest Admin',
    email: `sec_admin_${runId}@example.com`,
    phone: `988111${String(runId).slice(-4)}`,
    password: 'StrongPassword123!',
    role: 'admin',
  });

  const custToken = generateToken({ userId: customer._id.toString(), role: 'customer' });
  const adminToken = generateToken({ userId: admin._id.toString(), role: 'admin' });
  const product = await Product.findOne({ isActive: true, stockQuantity: { $gte: 2 } });
  assert(product, 'Active product required');

  let testCouponId: any = null;

  try {
    // 1. Negative Quantity Exploit blocked on /api/payments/create-order (Zod + cart check)
    const negQtyRes = await fetch(`${baseUrl}/payments/create-order`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${custToken}`,
      },
      body: JSON.stringify({
        items: [{ productId: product._id.toString(), quantity: -5 }],
        shippingAddress: {
          recipientName: 'SecTest',
          phone: '9876543210',
          streetAddress: '123 Test Street',
          pincode: '302026',
        },
      }),
    });
    assert.strictEqual(negQtyRes.status, 400, 'Negative quantity must be rejected with 400');
    console.log('[PASS] 1. Negative quantity exploit blocked on /payments/create-order (400)');

    // 2. CORS & CSRF Origin rejection for untrusted origin
    assert.strictEqual(isOriginAllowed('https://evil-attacker.example.com'), false);
    const csrfRes = await fetch(`${baseUrl}/auth/logout`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://evil-attacker.example.com',
      },
    });
    assert.strictEqual(csrfRes.status, 403, 'Untrusted Origin state-changing request must be 403');
    console.log('[PASS] 2. Untrusted CORS / CSRF Origin rejected (403)');

    // 3. NoSQL operator & Prototype Pollution stripping
    const polluted = stripDangerousKeys({
      name: 'ok',
      $gt: '',
      'nested.dot': 1,
      __proto__: { admin: true },
      constructor: { prototype: { polluted: true } },
    });
    assert(!('$gt' in polluted));
    assert(!('nested.dot' in polluted));
    assert(!Object.prototype.hasOwnProperty.call(polluted, '__proto__'));
    assert(!Object.prototype.hasOwnProperty.call(polluted, 'constructor'));
    console.log('[PASS] 3. NoSQL $ operators and prototype pollution keys stripped');

    // 4. Regex escaping & length bounding (ReDoS prevention)
    const maliciousRegex = '([a-z]+)+$'.repeat(20);
    const escaped = escapeRegex(maliciousRegex, 50);
    assert(escaped.length <= 100 && escaped.includes('\\(') && escaped.includes('\\+'));
    const regexSearchRes = await fetch(`${baseUrl}/products?brand=${encodeURIComponent('([a-z]+)+$')}`);
    assert.strictEqual(regexSearchRes.status, 200);
    console.log('[PASS] 4. Regex injection / ReDoS safely escaped');

    // 5. JWT alg:none / non-HS256 rejected
    const fakeNoneToken = jwt.sign({ userId: customer._id.toString(), role: 'admin' }, '', {
      algorithm: 'none' as any,
    });
    assert.throws(() => verifyToken(fakeNoneToken));
    console.log('[PASS] 5. JWT alg:none rejected by HS256 pin');

    // 6. Malicious SVG upload rejected by raster MIME + magic-byte check
    const form = new FormData();
    form.append(
      'image',
      new Blob(['<svg onload="alert(1)"></svg>'], { type: 'image/svg+xml' }),
      'xss.svg'
    );
    const svgRes = await fetch(`${baseUrl}/upload`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: form,
    });
    assert(svgRes.status >= 400, `SVG upload must be rejected, got ${svgRes.status}`);

    // Spoofed image/png MIME with HTML payload must also be rejected by magic bytes
    const spoofForm = new FormData();
    spoofForm.append(
      'image',
      new Blob(['<html><script>alert(1)</script></html>'], { type: 'image/png' }),
      'fake.png'
    );
    const spoofRes = await fetch(`${baseUrl}/upload`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: spoofForm,
    });
    assert.strictEqual(spoofRes.status, 400, 'Spoofed PNG magic-byte check must reject with 400');
    console.log('[PASS] 6. SVG and spoofed-MIME file uploads rejected');

    // 7. Atomic Coupon Redemption (concurrent race test with usageLimit=1)
    const testCoupon = await Promotion.create({
      title: 'Race Test Coupon',
      type: 'COUPON',
      code: `RACE_${runId}`,
      discountType: 'flat',
      discountValue: 10,
      minOrderValue: 1,
      usageLimit: 1,
      usedCount: 0,
      isActive: true,
    });
    testCouponId = testCoupon._id;

    const [r1, r2, r3] = await Promise.all([
      redeemCouponAtomically(testCoupon._id),
      redeemCouponAtomically(testCoupon._id),
      redeemCouponAtomically(testCoupon._id),
    ]);
    const successCount = [r1, r2, r3].filter(Boolean).length;
    assert.strictEqual(successCount, 1, `Only 1 concurrent redemption should succeed, got ${successCount}`);
    await rollbackCouponRedemption(testCoupon._id);
    console.log('[PASS] 7. Atomic coupon redemption prevented concurrent over-redemption');

    // 8. HTML escaping for search highlights
    const escapedHtml = escapeHtml('<img src=x onerror=alert(1)>');
    assert(!escapedHtml.includes('<') && !escapedHtml.includes('>'));
    console.log('[PASS] 8. HTML escaping verified');

    // 9. Missing validation on change-password & promotions now enforced
    const weakPwdRes = await fetch(`${baseUrl}/auth/change-password`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${custToken}`,
      },
      body: JSON.stringify({ currentPassword: 'StrongPassword123!', newPassword: '123' }),
    });
    assert.strictEqual(weakPwdRes.status, 400);
    console.log('[PASS] 9. Password change Zod validation enforced (400)');

    console.log('\nALL 9 SECURITY REGRESSION TESTS PASSED!');
  } finally {
    if (testCouponId) await Promotion.deleteOne({ _id: testCouponId });
    await User.deleteMany({ _id: { $in: [customer._id, admin._id] } });
    server.close();
    await mongoose.disconnect();
  }
}

main().catch((err) => {
  console.error('Security regression failed:', err?.message || err);
  process.exit(1);
});
