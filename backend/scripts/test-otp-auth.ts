import { connectDB } from '../src/config/db.js';
import { User } from '../src/models/User.js';
import { Otp } from '../src/models/Otp.js';
import { createApp } from '../src/app.js';
import http from 'http';
import bcrypt from 'bcryptjs';

async function runOtpTests() {
  console.log('\n======================================================');
  console.log('  🧪 TESTING MOBILE-FIRST OTP AUTHENTICATION SYSTEM');
  console.log('======================================================\n');

  await connectDB();

  const app = createApp();
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const port = (server.address() as any).port;
  const baseUrl = `http://localhost:${port}/api`;

  let passCount = 0;
  let failCount = 0;

  function assert(condition: boolean, testName: string, detail?: string) {
    if (condition) {
      console.log(`  ✅ PASS: ${testName} ${detail ? `(${detail})` : ''}`);
      passCount++;
    } else {
      console.error(`  ❌ FAIL: ${testName} ${detail ? `(${detail})` : ''}`);
      failCount++;
    }
  }

  try {
    const testPhone = String(Math.floor(7000000000 + Math.random() * 2999999999));

    // Test 1: Reject invalid phone numbers
    const invalidRes = await fetch(`${baseUrl}/auth/otp/request`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: '123' }),
    });
    assert(invalidRes.status === 400, 'Invalid Phone Validation', 'Short phone rejected (400)');

    // Test 2: Request OTP for valid mobile number
    const reqRes = await fetch(`${baseUrl}/auth/otp/request`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: testPhone }),
    });
    const reqData = await reqRes.json();
    assert(
      reqRes.status === 200 && reqData.success === true && reqData.resendCooldown === 30,
      'OTP Request Success',
      `Target: +91 ${testPhone}`
    );

    // Verify OTP was hashed in MongoDB
    const otpDoc = await Otp.findOne({ phone: testPhone });
    assert(
      !!otpDoc && otpDoc.otpHash && otpDoc.otpHash.startsWith('$2'),
      'Secure Hashed OTP Storage',
      'Stored as bcrypt hash, never plaintext'
    );

    // Test 3: Resend cooldown enforcement
    const cooldownRes = await fetch(`${baseUrl}/auth/otp/request`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: testPhone }),
    });
    assert(cooldownRes.status === 429, 'Resend Cooldown Enforcement', 'Rapid re-request blocked with 429');

    // Test 4: Verification with incorrect OTP
    const wrongVerifyRes = await fetch(`${baseUrl}/auth/otp/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: testPhone, otp: '000000' }),
    });
    const wrongData = await wrongVerifyRes.json();
    assert(
      wrongVerifyRes.status === 400 && wrongData.message.includes('attempt'),
      'Incorrect OTP Handling',
      'Rejected with remaining attempts warning'
    );

    // Test 5: Successful verification using known OTP
    // Create a known OTP document for testing
    const knownPhone = String(Math.floor(6000000000 + Math.random() * 3999999999));
    const knownCode = '654321';
    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash(knownCode, salt);
    await Otp.create({
      phone: knownPhone,
      otpHash: hash,
      expiresAt: new Date(Date.now() + 5 * 60 * 1000),
      attempts: 0,
      lastSentAt: new Date(),
    });

    const verifyRes = await fetch(`${baseUrl}/auth/otp/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: knownPhone, otp: knownCode, name: 'Pooja Verma' }),
    });
    const verifyData = await verifyRes.json();
    assert(
      verifyRes.status === 200 && verifyData.success && verifyData.token && verifyData.isNewUser === true,
      'Successful OTP Verification & Customer Onboarding',
      `Customer created: ${verifyData.user.name}`
    );

    // Test 6: Replay attack prevention (consumed OTP cannot be reused)
    const replayRes = await fetch(`${baseUrl}/auth/otp/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: knownPhone, otp: knownCode }),
    });
    assert(replayRes.status === 400, 'Replay Attack Prevention', 'Second verification attempt rejected');

    // Test 7: Verify session restoration on /auth/me using token
    const meRes = await fetch(`${baseUrl}/auth/me`, {
      headers: { Authorization: `Bearer ${verifyData.token}` },
    });
    const meData = await meRes.json();
    assert(
      meRes.status === 200 && meData.user.phone === knownPhone && meData.user.role === 'customer',
      'Session Restoration',
      `Customer profile restored for phone: ${meData.user.phone}`
    );

    // Test 8: Admin privilege separation (Admin phone cannot authenticate via customer OTP)
    let adminUser = await User.findOne({ role: 'admin' });
    if (!adminUser) {
      adminUser = await User.create({
        name: 'Ops Lead',
        email: 'ops@bhomjimart.com',
        phone: '9876543999',
        role: 'admin',
        status: 'active',
        password: 'Password123!',
      });
    }

    const adminOtpCode = '112233';
    const adminHash = await bcrypt.hash(adminOtpCode, salt);
    await Otp.create({
      phone: adminUser.phone,
      otpHash: adminHash,
      expiresAt: new Date(Date.now() + 5 * 60 * 1000),
      attempts: 0,
      lastSentAt: new Date(),
    });

    const adminOtpVerifyRes = await fetch(`${baseUrl}/auth/otp/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: adminUser.phone, otp: adminOtpCode }),
    });
    const adminOtpData = await adminOtpVerifyRes.json();
    assert(
      adminOtpVerifyRes.status === 200 && adminOtpData.user.role === 'customer',
      'Storefront Sign-In for Admin Number',
      'Allowed to sign in to storefront with scoped customer role'
    );

    // Verify this customer-scoped token is strictly blocked from admin routes
    const adminRouteRes = await fetch(`${baseUrl}/admin/categories`, {
      headers: { Authorization: `Bearer ${adminOtpData.token}` },
    });
    assert(
      adminRouteRes.status === 403,
      'Admin Privilege Separation Shield',
      'Customer OTP session strictly blocked from admin resources (403)'
    );

    // Test 9: Refresh Token Rotation
    const refreshRes = await fetch(`${baseUrl}/auth/refresh-token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: verifyData.refreshToken }),
    });
    const refreshData = await refreshRes.json();
    assert(
      refreshRes.status === 200 && !!refreshData.token && !!refreshData.refreshToken,
      'Refresh Token Rotation',
      'Issued fresh access token and rotated refresh token'
    );

    // Cleanup test data
    await Otp.deleteMany({ phone: { $in: [testPhone, knownPhone, adminUser.phone] } });
    await User.deleteMany({ phone: { $in: [testPhone, knownPhone] } });

    console.log('\n======================================================');
    console.log(`  🏁 OTP SUITE RESULTS: ${passCount} PASSED, ${failCount} FAILED`);
    console.log('======================================================\n');

    server.close();
    process.exit(failCount === 0 ? 0 : 1);
  } catch (err: any) {
    console.error('Test execution failed:', err);
    server.close();
    process.exit(1);
  }
}

runOtpTests();
