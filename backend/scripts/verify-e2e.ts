import { connectDB } from '../src/config/db.js';
import { User } from '../src/models/User.js';
import { Product } from '../src/models/Product.js';
import { Category } from '../src/models/Category.js';
import { Order } from '../src/models/Order.js';
import { Payment } from '../src/models/Payment.js';
import { Settings } from '../src/models/Settings.js';
import { createApp } from '../src/app.js';
import http from 'http';

interface TestResult {
  step: string;
  success: boolean;
  details?: string;
  error?: string;
}

const results: TestResult[] = [];

function logPass(step: string, details?: string) {
  console.log(`  ✅ PASS: ${step} ${details ? `(${details})` : ''}`);
  results.push({ step, success: true, details });
}

function logFail(step: string, error: string) {
  console.error(`  ❌ FAIL: ${step} - ${error}`);
  results.push({ step, success: false, error });
}

async function runE2E() {
  console.log('\n======================================================');
  console.log('  🧪 STARTING PHASE 5 END-TO-END INTEGRATION TEST SUITE');
  console.log('======================================================\n');

  // Connect Database
  await connectDB();

  // Create Express App & ephemeral HTTP test server
  const app = createApp();
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const port = (server.address() as any).port;
  const baseUrl = `http://localhost:${port}/api`;

  let customerToken = '';
  let adminToken = '';
  let testProductId = '';
  let initialStock = 0;
  let testOrderId = '';
  let secondOrderId = '';

  try {
    // ---------------------------------------------------------
    // 1. Customer Authentication Lifecycle
    // ---------------------------------------------------------
    console.log('\n[1/7] Testing Customer Authentication...');
    const testEmail = `shopper_${Date.now()}@example.com`;
    const testPhone = String(Math.floor(6000000000 + Math.random() * 3999999999));
    const regRes = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Aarav Sharma',
        email: testEmail,
        phone: testPhone,
        password: 'Password123!',
      }),
    });
    const regData = await regRes.json();
    if (regRes.ok && regData.token) {
      customerToken = regData.token;
      logPass('Customer Registration', `User: ${regData.user.name}`);
    } else {
      throw new Error(regData.message || 'Registration failed');
    }

    const meRes = await fetch(`${baseUrl}/auth/me`, {
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    const meData = await meRes.json();
    if (meRes.ok && meData.user?.role === 'customer') {
      logPass('Customer Profile Verification', `Role: ${meData.user.role}`);
    } else {
      throw new Error('Profile verification failed');
    }

    // ---------------------------------------------------------
    // 2. Admin Authentication & RBAC
    // ---------------------------------------------------------
    console.log('\n[2/7] Testing Admin Authentication & RBAC...');
    
    // Ensure admin user exists with known password
    let adminUser = await User.findOne({ email: 'admin@grocerymart.com' });
    if (!adminUser) {
      adminUser = new User({
        name: 'Store Ops Lead',
        email: 'admin@grocerymart.com',
        phone: '9876543210',
        password: 'Password123!',
        role: 'admin',
        status: 'active',
      });
      await adminUser.save();
    } else {
      adminUser.password = 'Password123!';
      adminUser.role = 'admin';
      await adminUser.save();
    }

    // Ensure store settings exist with 560038
    let storeSettings = await Settings.findOne();
    if (!storeSettings) {
      await Settings.create({
        storeName: 'Bhomji Grocery Mart',
        serviceablePincodes: ['560038', '560008', '560075', '560001'],
        deliveryFee: 30,
        freeDeliveryThreshold: 499,
        minOrderValue: 150,
        isCodEnabled: true,
        isRazorpayEnabled: true,
      });
    } else if (!storeSettings.serviceablePincodes.includes('560038')) {
      storeSettings.serviceablePincodes.push('560038');
      await storeSettings.save();
    }

    const adminLoginRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@grocerymart.com',
        password: 'Password123!',
      }),
    });
    const adminData = await adminLoginRes.json();
    if (adminLoginRes.ok && adminData.token && adminData.user.role === 'admin') {
      adminToken = adminData.token;
      logPass('Admin Credentials Verification', `Admin: ${adminData.user.name}`);
    } else {
      throw new Error(`Admin authentication failed: ${adminData.message || 'unknown error'}`);
    }

    // RBAC check: customer attempting to access admin route must be 403 Forbidden
    const forbiddenRes = await fetch(`${baseUrl}/admin/stats`, {
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    if (forbiddenRes.status === 403) {
      logPass('RBAC Shield', 'Customer correctly blocked from accessing admin stats (403)');
    } else {
      logFail('RBAC Shield', `Expected 403, got ${forbiddenRes.status}`);
    }

    // ---------------------------------------------------------
    // 3. Pincode Serviceability Validation
    // ---------------------------------------------------------
    console.log('\n[3/7] Testing Pincode Serviceability...');
    const validPinRes = await fetch(`${baseUrl}/orders/validate-pincode`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pincode: '560038' }),
    });
    const validPinData = await validPinRes.json();
    if (validPinData.isServiceable) {
      logPass('Valid Pincode Allowed', '560038 is serviceable');
    } else {
      logFail('Valid Pincode Allowed', '560038 should be serviceable');
    }

    const invalidPinRes = await fetch(`${baseUrl}/orders/validate-pincode`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pincode: '999999' }),
    });
    const invalidPinData = await invalidPinRes.json();
    if (!invalidPinData.isServiceable) {
      logPass('Invalid Pincode Blocked', '999999 rejected cleanly');
    } else {
      logFail('Invalid Pincode Blocked', '999999 should not be serviceable');
    }

    // ---------------------------------------------------------
    // 4. Catalog & Stock Verification
    // ---------------------------------------------------------
    console.log('\n[4/7] Finding Active Test SKU in Catalog...');
    let targetProduct = await Product.findOne({ isActive: true, stockQuantity: { $gt: 10 } });
    if (!targetProduct) {
      // Create seed product if none exists
      let cat = await Category.findOne();
      if (!cat) {
        cat = await Category.create({ name: 'Fresh Produce', slug: 'fresh-produce', displayOrder: 1 });
      }
      targetProduct = await Product.create({
        name: 'Organic Shimla Apples',
        slug: `organic-apples-${Date.now()}`,
        category: cat._id,
        mrp: 180,
        sellingPrice: 150,
        unit: '1 kg',
        stockQuantity: 50,
        isActive: true,
      });
    }
    testProductId = String(targetProduct._id);
    initialStock = targetProduct.stockQuantity;
    logPass('Catalog Stock Initialized', `${targetProduct.name} - Stock: ${initialStock} ${targetProduct.unit}`);

    // ---------------------------------------------------------
    // 5. Order Placement & Inventory Decrement
    // ---------------------------------------------------------
    console.log('\n[5/7] Placing Order & Verifying Stock Decrement...');
    const orderQty = 2;
    const orderRes = await fetch(`${baseUrl}/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${customerToken}`,
      },
      body: JSON.stringify({
        items: [{ productId: testProductId, quantity: orderQty }],
        shippingAddress: {
          recipientName: 'Aarav Sharma',
          phone: '9876543210',
          streetAddress: 'Flat 402, Green Glen Layout, Indiranagar',
          landmark: 'Opposite BDA Complex',
          pincode: '560038',
          city: 'Bengaluru',
          state: 'Karnataka',
        },
        paymentMethod: 'COD',
        notes: 'Please ring bell twice',
      }),
    });
    const orderData = await orderRes.json();
    if (orderRes.ok && orderData.order) {
      testOrderId = orderData.order._id;
      logPass('Order Placement', `Order #${orderData.order.orderNumber} placed via COD`);
    } else {
      throw new Error(orderData.message || 'Order creation failed');
    }

    // Verify stock was decremented in DB
    const updatedProd = await Product.findById(testProductId);
    if (updatedProd && updatedProd.stockQuantity === initialStock - orderQty) {
      logPass(
        'Inventory Decrement',
        `Stock decreased from ${initialStock} to ${updatedProd.stockQuantity}`
      );
    } else {
      logFail(
        'Inventory Decrement',
        `Expected ${initialStock - orderQty}, got ${updatedProd?.stockQuantity}`
      );
    }

    // ---------------------------------------------------------
    // 6. Admin Fulfillment Progression & COD Auto-Reconciliation
    // ---------------------------------------------------------
    console.log('\n[6/7] Testing Admin Fulfillment Pipeline to Delivery...');
    const transitions = ['Confirmed', 'Preparing', 'Out for Delivery', 'Delivered'];
    for (const st of transitions) {
      const advanceRes = await fetch(`${baseUrl}/admin/orders/${testOrderId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ orderStatus: st }),
      });
      const advData = await advanceRes.json();
      if (advData.success && advData.order.orderStatus === st) {
        logPass(`Status Transition: ${st}`);
      } else {
        throw new Error(`Failed to advance order to ${st}`);
      }
    }

    // Verify COD delivery automatically transitioned paymentStatus to Paid
    const finalOrder = await Order.findById(testOrderId);
    const finalPayment = await Payment.findOne({ order: testOrderId });
    if (finalOrder?.paymentStatus === 'Paid') {
      logPass('COD Auto-Reconciliation', 'Order paymentStatus automatically marked as "Paid"');
    } else {
      logFail('COD Auto-Reconciliation', `Expected "Paid", got "${finalOrder?.paymentStatus}"`);
    }

    if (finalPayment?.status === 'Successful') {
      logPass('Payment Model Reconciliation', 'Payment transaction marked "Successful"');
    } else {
      logFail('Payment Model Reconciliation', `Expected "Successful", got "${finalPayment?.status}"`);
    }

    // ---------------------------------------------------------
    // 7. Order Cancellation & Stock Rollback
    // ---------------------------------------------------------
    console.log('\n[7/7] Testing Cancellation & Stock Rollback...');
    // Place a second order of 3 units
    const order2Qty = 3;
    const stockBeforeSecond = (await Product.findById(testProductId))!.stockQuantity;

    const ord2Res = await fetch(`${baseUrl}/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${customerToken}`,
      },
      body: JSON.stringify({
        items: [{ productId: testProductId, quantity: order2Qty }],
        shippingAddress: {
          recipientName: 'Aarav Sharma',
          phone: '9876543210',
          streetAddress: '12th Main, Indiranagar',
          pincode: '560038',
          city: 'Bengaluru',
          state: 'Karnataka',
        },
        paymentMethod: 'COD',
      }),
    });
    const ord2Data = await ord2Res.json();
    secondOrderId = ord2Data.order._id;

    // Admin cancels second order
    const cancelRes = await fetch(`${baseUrl}/admin/orders/${secondOrderId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        orderStatus: 'Cancelled',
        cancelReason: 'Customer requested change of delivery slot',
      }),
    });
    const cancelData = await cancelRes.json();
    if (cancelData.success && cancelData.order.orderStatus === 'Cancelled') {
      logPass('Order Cancellation', 'Order marked Cancelled');
    }

    // Check that stock was rolled back to stockBeforeSecond
    const restoredProd = await Product.findById(testProductId);
    if (restoredProd && restoredProd.stockQuantity === stockBeforeSecond) {
      logPass(
        'Inventory Restoration',
        `Stock rolled back from ${stockBeforeSecond - order2Qty} back to ${restoredProd.stockQuantity}`
      );
    } else {
      logFail(
        'Inventory Restoration',
        `Expected ${stockBeforeSecond}, got ${restoredProd?.stockQuantity}`
      );
    }

    // Clean up test orders & customer from DB
    await Order.deleteMany({ _id: { $in: [testOrderId, secondOrderId] } });
    await Payment.deleteMany({ order: { $in: [testOrderId, secondOrderId] } });
    await User.deleteOne({ email: testEmail });
    // Restore product stock back to initial
    await Product.findByIdAndUpdate(testProductId, { stockQuantity: initialStock });
    logPass('Teardown & Cleanup', 'Temporary test orders and user cleaned up gracefully');

  } catch (err: any) {
    console.error('\n❌ Uncaught Exception in Test Suite:', err.message);
  } finally {
    server.close();
  }

  console.log('\n======================================================');
  console.log(`  🏁 TEST RUN SUMMARY: ${results.filter((r) => r.success).length} PASSED, ${results.filter((r) => !r.success).length} FAILED`);
  console.log('======================================================\n');

  if (results.some((r) => !r.success)) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runE2E();
