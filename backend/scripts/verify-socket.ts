import http from 'http';
import assert from 'assert';
import { io as createClient } from '../../frontend/node_modules/socket.io-client/build/esm/index.js';
import { createApp } from '../src/app.js';
import { initSocketServer, emitToAdmins, emitToUser } from '../src/services/socketService.js';
import { generateToken } from '../src/utils/jwt.js';

async function main() {
  console.log('--- Bhomji Mart Socket.IO Integration Verification ---');
  const app = createApp();
  const httpServer = http.createServer(app);
  initSocketServer(httpServer);

  await new Promise<void>((resolve) => httpServer.listen(0, '127.0.0.1', () => resolve()));
  const { port } = httpServer.address() as { port: number };
  const url = `http://127.0.0.1:${port}`;

  try {
    // 1. Unauthenticated connection must be rejected
    await new Promise<void>((resolve, reject) => {
      const unauthSocket = createClient(url, { reconnection: false });
      unauthSocket.on('connect', () => {
        unauthSocket.disconnect();
        reject(new Error('Unauthenticated socket should not connect'));
      });
      unauthSocket.on('connect_error', (err) => {
        assert(err.message.includes('Authentication required'));
        unauthSocket.disconnect();
        resolve();
      });
    });
    console.log('[PASS] 1. Unauthenticated socket rejected');

    // 2. Connect Admin, Customer A, and Customer B
    const adminToken = generateToken({ userId: 'admin_1', role: 'admin', email: 'admin@test.com' });
    const custAToken = generateToken({ userId: 'cust_a', role: 'customer', email: 'a@test.com' });
    const custBToken = generateToken({ userId: 'cust_b', role: 'customer', email: 'b@test.com' });

    const adminSocket = createClient(url, { auth: { token: adminToken, client: 'admin' } });
    const custASocket = createClient(url, { auth: { token: custAToken, client: 'customer' } });
    const custBSocket = createClient(url, { auth: { token: custBToken, client: 'customer' } });

    await Promise.all([
      new Promise<void>((res) => adminSocket.on('socket:ready', () => res())),
      new Promise<void>((res) => custASocket.on('socket:ready', () => res())),
      new Promise<void>((res) => custBSocket.on('socket:ready', () => res())),
    ]);
    console.log('[PASS] 2. Authenticated Admin & Customers connected and joined rooms');

    // 3. emitToAdmins reaches adminSocket only (not customers)
    let custAReceivedOrderNew = false;
    custASocket.on('order:new', () => {
      custAReceivedOrderNew = true;
    });

    await new Promise<void>((resolve) => {
      adminSocket.once('order:new', (payload) => {
        assert.strictEqual(payload.orderNumber, 'BM-TEST-101');
        resolve();
      });
      emitToAdmins('order:new', { orderNumber: 'BM-TEST-101', total: 250 });
    });
    await new Promise((r) => setTimeout(r, 100));
    assert.strictEqual(custAReceivedOrderNew, false, 'Customer must not receive admin room events');
    console.log('[PASS] 3. Admin room isolation verified');

    // 4. emitToUser reaches Customer A only (not Customer B)
    let custBReceivedStatus = false;
    custBSocket.on('order:status_updated', () => {
      custBReceivedStatus = true;
    });

    await new Promise<void>((resolve) => {
      custASocket.once('order:status_updated', (payload) => {
        assert.strictEqual(payload.orderStatus, 'Out for Delivery');
        resolve();
      });
      emitToUser('cust_a', 'order:status_updated', {
        orderId: 'ord_1',
        orderStatus: 'Out for Delivery',
      });
    });
    await new Promise((r) => setTimeout(r, 100));
    assert.strictEqual(custBReceivedStatus, false, 'Customer B must not receive Customer A order updates');
    console.log('[PASS] 4. Customer room isolation verified');

    adminSocket.disconnect();
    custASocket.disconnect();
    custBSocket.disconnect();
    console.log('\nALL 4 SOCKET.IO VERIFICATIONS PASSED!');
  } finally {
    httpServer.close();
  }
}

main().catch((err) => {
  console.error('Socket verification failed:', err);
  process.exit(1);
});
