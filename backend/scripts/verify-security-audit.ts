import { connectDB } from '../src/config/db.js';
import { User } from '../src/models/User.js';
import { Product } from '../src/models/Product.js';
import { Category } from '../src/models/Category.js';
import { Order } from '../src/models/Order.js';
import { Address } from '../src/models/Address.js';
import { Settings } from '../src/models/Settings.js';
import { createApp } from '../src/app.js';
import http from 'http';
import bcrypt from 'bcryptjs';

interface TestResult {
  name: string;
  success: boolean;
  details?: string;
  error?: string;
}

const results: TestResult[] = [];

function pass(name: string, details?: string) {
  console.log(`  ✅ PASS: ${name} ${details ? `(${details})` : ''}`);
  results.push({ name, success: true, details });
}

function fail(name: string, error: string) {
  console.error(`  ❌ FAIL: ${name} - ${error}`);
  results.push({ name, success: false, error });
}

async function runSecurityAuditTests() {
  console.log('\n======================================================');
  console.log('  🛡️  BHOMJI MART APPLICATION SECURITY & INTEGRITY SUITE');
  console.log('======================================================\n');

  await connectDB();

  const app = createApp();
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const port = (server.address() as any).port;
  const baseUrl = `http://localhost:${port}/api`;

  const timestamp = Date.now();
  const customerA_Email = `cust_a_${timestamp}@test.com`;
  const customerA_Phone = String(Math.floor(6100000000 + Math.random() * 899999999));
  const customerB_Email = `cust_b_${timestamp}@test.com`;
  const customerB_Phone = String(Math.floor(7100000000 + Math.random() * 899999999));
  const adminEmail = `admin_sec_${timestamp}@test.com`;
  const adminPhone = String(Math.floor(8100000000 + Math.random() * 899999999));

  let tokenA = '';
  let tokenB = '';
  let tokenAdmin = '';
  let userA_Id = '';
  let userB_Id = '';
  let orderA_Id = '';
  let addressA_Id = '';
  let testProductId = '';

  try {
    // -------------------------------------------------------------
    // Test 1: Privilege Escalation Shield on Public Registration
    // -------------------------------------------------------------
    console.log('[1/7] Testing Public Registration Role Escalation Shield...');
    const exploitReg = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Attacker Attempting Escalation',
        email: customerA_Email,
        phone: customerA_Phone,
        password: 'Password123!',
        role: 'admin', // Malicious payload attempting admin grant
      }),
    });
    const exploitData = await exploitReg.json();

    if (exploitReg.ok && exploitData.token) {
      tokenA = exploitData.token;
      userA_Id = exploitData.user.id || exploitData.user._id;
      if (exploitData.user.role === 'customer') {
        pass('Privilege Escalation Shield', 'Public registration strictly enforced customer role');
      } else {
        fail('Privilege Escalation Shield', `Server granted role: ${exploitData.user.role}`);
      }
    } else {
      fail('Privilege Escalation Shield', exploitData.message || 'Registration failed');
    }

    // Register Customer B
    const regB = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Honest Shopper B',
        email: customerB_Email,
        phone: customerB_Phone,
        password: 'Password123!',
      }),
    });
    const dataB = await regB.json();
    tokenB = dataB.token;
    userB_Id = dataB.user.id || dataB.user._id;

    // -------------------------------------------------------------
    // Test 2: Admin Password Verification (No Backdoor)
    // -------------------------------------------------------------
    console.log('\n[2/7] Testing Admin Bcrypt Verification & Backdoor Removal...');
    const adminUser = new User({
      name: 'Security Admin',
      email: adminEmail,
      phone: adminPhone,
      password: 'RealSecurePassword2026!',
      role: 'admin',
      status: 'active',
    });
    await adminUser.save();

    // 2a. Attempt login with backdoor password 'admin123' -> MUST FAIL
    const backdoorLogin = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: adminEmail,
        password: 'admin123',
      }),
    });
    if (backdoorLogin.status === 401) {
      pass('Backdoor Removal', 'Backdoor password "admin123" rejected with 401');
    } else {
      fail('Backdoor Removal', `Expected 401, got ${backdoorLogin.status}`);
    }

    // 2b. Attempt login with valid bcrypt password -> MUST PASS
    const validAdminLogin = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: adminEmail,
        password: 'RealSecurePassword2026!',
      }),
    });
    const validAdminData = await validAdminLogin.json();
    if (validAdminLogin.ok && validAdminData.token && validAdminData.user.role === 'admin') {
      tokenAdmin = validAdminData.token;
      pass('Real Admin Authentication', 'Admin authenticated cleanly with bcrypt password');
    } else {
      fail('Real Admin Authentication', validAdminData.message || 'Login failed');
    }

    // -------------------------------------------------------------
    // Test 3: Unauthenticated File Upload Protection
    // -------------------------------------------------------------
    console.log('\n[3/7] Testing Upload Route Authentication Barrier...');
    const guestUpload = await fetch(`${baseUrl}/upload`, {
      method: 'POST',
    });
    if (guestUpload.status === 401) {
      pass('Upload Route Shield (Guest)', 'Unauthenticated upload rejected with 401');
    } else {
      fail('Upload Route Shield (Guest)', `Expected 401, got ${guestUpload.status}`);
    }

    const customerUpload = await fetch(`${baseUrl}/upload`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    if (customerUpload.status === 403) {
      pass('Upload Route Shield (Customer)', 'Non-admin upload rejected with 403 Forbidden');
    } else {
      fail('Upload Route Shield (Customer)', `Expected 403, got ${customerUpload.status}`);
    }

    // -------------------------------------------------------------
    // Test 4: Customer IDOR Protection on Addresses
    // -------------------------------------------------------------
    console.log('\n[4/7] Testing IDOR Protection on Customer Addresses...');
    // Customer A creates an address
    const addAddrRes = await fetch(`${baseUrl}/addresses`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify({
        recipientName: 'Customer A Doorstep',
        phone: customerA_Phone,
        streetAddress: 'Plot 10, Mahapura',
        pincode: '302026',
        city: 'Jaipur',
        state: 'Rajasthan',
      }),
    });
    const addAddrData = await addAddrRes.json();
    addressA_Id = addAddrData.address?._id;

    // Customer B attempts to modify Customer A's address
    const idorAddrEdit = await fetch(`${baseUrl}/addresses/${addressA_Id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenB}`,
      },
      body: JSON.stringify({
        recipientName: 'Hacked Recipient',
        phone: customerB_Phone,
        streetAddress: 'Hacked Address',
        pincode: '302026',
        city: 'Jaipur',
        state: 'Rajasthan',
      }),
    });
    if (idorAddrEdit.status === 404) {
      pass('Address IDOR Edit Shield', 'Customer B blocked from editing Customer A address (404 Not Found in scope)');
    } else {
      fail('Address IDOR Edit Shield', `Expected 404, got ${idorAddrEdit.status}`);
    }

    // Customer B attempts to delete Customer A's address
    const idorAddrDel = await fetch(`${baseUrl}/addresses/${addressA_Id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${tokenB}` },
    });
    if (idorAddrDel.status === 404) {
      pass('Address IDOR Delete Shield', 'Customer B blocked from deleting Customer A address (404 Not Found in scope)');
    } else {
      fail('Address IDOR Delete Shield', `Expected 404, got ${idorAddrDel.status}`);
    }

    // -------------------------------------------------------------
    // Test 5: Customer IDOR Protection on Orders
    // -------------------------------------------------------------
    console.log('\n[5/7] Testing IDOR Protection on Customer Orders...');
    // Ensure test product exists
    let cat = await Category.findOne();
    if (!cat) {
      cat = await Category.create({ name: 'General Groceries', slug: 'general-groceries', displayOrder: 1 });
    }
    const product = await Product.create({
      name: 'Test Basmati Rice',
      slug: `test-rice-${timestamp}`,
      category: cat._id,
      mrp: 160,
      sellingPrice: 120,
      unit: '1 kg',
      stockQuantity: 100,
      isActive: true,
    });
    testProductId = String(product._id);

    // Ensure store settings has 302026
    let settings = await Settings.findOne();
    if (!settings) {
      settings = await Settings.create({
        storeName: 'Bhomji Mart',
        serviceablePincodes: ['302026', '302001', '302020'],
        deliveryCharge: 30,
        freeDeliveryThreshold: 499,
        minimumOrderValue: 50,
      });
    } else if (!settings.serviceablePincodes.includes('302026')) {
      settings.serviceablePincodes.push('302026');
      await settings.save();
    }

    // Customer A places Order
    const placeRes = await fetch(`${baseUrl}/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify({
        items: [{ productId: testProductId, quantity: 1 }],
        shippingAddress: {
          recipientName: 'Customer A',
          phone: customerA_Phone,
          streetAddress: 'Mahapura Ajmer Road',
          pincode: '302026',
          city: 'Jaipur',
          state: 'Rajasthan',
        },
        paymentMethod: 'COD',
      }),
    });
    const placeData = await placeRes.json();
    orderA_Id = placeData.order?._id;

    // Customer B attempts to view Customer A's order by ID
    const idorViewRes = await fetch(`${baseUrl}/orders/${orderA_Id}`, {
      headers: { Authorization: `Bearer ${tokenB}` },
    });
    if (idorViewRes.status === 403) {
      pass('Order IDOR View Shield', 'Customer B blocked with 403 Access Denied');
    } else {
      fail('Order IDOR View Shield', `Expected 403, got ${idorViewRes.status}`);
    }

    // Customer B attempts to cancel Customer A's order
    const idorCancelRes = await fetch(`${baseUrl}/orders/${orderA_Id}/cancel`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenB}`,
      },
      body: JSON.stringify({ reason: 'Malicious cancellation' }),
    });
    if (idorCancelRes.status === 404) {
      pass('Order IDOR Cancel Shield', 'Customer B blocked with 404 Not Found in customer scope');
    } else {
      fail('Order IDOR Cancel Shield', `Expected 404, got ${idorCancelRes.status}`);
    }

    // -------------------------------------------------------------
    // Test 6: Price Tamper Resistance
    // -------------------------------------------------------------
    console.log('\n[6/7] Testing Server-Side Price Recalculation (Price Tamper Shield)...');
    // Customer B tries to buy ₹120 rice for ₹1
    const tamperedOrderRes = await fetch(`${baseUrl}/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenB}`,
      },
      body: JSON.stringify({
        items: [
          {
            productId: testProductId,
            quantity: 1,
            price: 1, // Tampered price
            sellingPrice: 1,
            mrp: 1,
            total: 1,
          },
        ],
        shippingAddress: {
          recipientName: 'Customer B',
          phone: customerB_Phone,
          streetAddress: 'Jaipur Central',
          pincode: '302026',
          city: 'Jaipur',
          state: 'Rajasthan',
        },
        paymentMethod: 'COD',
      }),
    });
    const tamperedData = await tamperedOrderRes.json();
    if (tamperedOrderRes.ok && tamperedData.order) {
      const recordedPrice = tamperedData.order.items[0].price;
      const recordedSubtotal = tamperedData.order.subtotal;
      if (recordedPrice === 120 && recordedSubtotal === 120) {
        pass('Price Tamper Resistance', 'Server recalculated true DB price of ₹120, ignoring client ₹1 input');
      } else {
        fail('Price Tamper Resistance', `Server accepted tampered price: ₹${recordedPrice}`);
      }
      await Order.findByIdAndDelete(tamperedData.order._id);
    } else {
      fail('Price Tamper Resistance', tamperedData.message || 'Order failed');
    }

    // -------------------------------------------------------------
    // Test 7: Non-Serviceable Pincode Order Rejection
    // -------------------------------------------------------------
    console.log('\n[7/7] Testing Non-Serviceable Pincode Rejection...');
    const unserviceableRes = await fetch(`${baseUrl}/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenB}`,
      },
      body: JSON.stringify({
        items: [{ productId: testProductId, quantity: 1 }],
        shippingAddress: {
          recipientName: 'Customer B Outside Area',
          phone: customerB_Phone,
          streetAddress: 'Connaught Place',
          pincode: '110001', // New Delhi - Non-serviceable for Bhomji Mart Jaipur
          city: 'New Delhi',
          state: 'Delhi',
        },
        paymentMethod: 'COD',
      }),
    });
    const unserviceableData = await unserviceableRes.json();
    if (unserviceableRes.status === 400 && unserviceableData.message?.includes('110001')) {
      pass('Serviceability Barrier', 'Order to non-serviceable pincode 110001 rejected with 400');
    } else {
      fail('Serviceability Barrier', `Expected 400, got ${unserviceableRes.status}: ${unserviceableData.message}`);
    }

    // Teardown fixtures
    await User.deleteMany({ _id: { $in: [userA_Id, userB_Id, adminUser._id] } });
    await Address.deleteMany({ _id: addressA_Id });
    await Order.deleteMany({ _id: orderA_Id });
    await Product.findByIdAndDelete(testProductId);
    pass('Security Teardown', 'All test users, addresses, orders, and products cleaned up cleanly');

  } catch (err: any) {
    console.error('\n❌ Uncaught Exception in Security Suite:', err.message);
  } finally {
    server.close();
  }

  console.log('\n======================================================');
  console.log(`  🏁 SECURITY SUITE SUMMARY: ${results.filter((r) => r.success).length} PASSED, ${results.filter((r) => !r.success).length} FAILED`);
  console.log('======================================================\n');

  if (results.some((r) => !r.success)) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runSecurityAuditTests();

