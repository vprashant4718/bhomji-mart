import http from 'http';
import crypto from 'crypto';
import assert from 'assert';
import mongoose from 'mongoose';
import { ENV } from '../src/config/env.js';
import { createApp } from '../src/app.js';
import { WebhookEvent } from '../src/models/WebhookEvent.js';

async function main() {
  console.log('--- Bhomji Mart Meta WhatsApp Webhook Verification ---');

  // Ensure verify token is loaded from backend/.env
  assert(
    ENV.WHATSAPP_WEBHOOK_VERIFY_TOKEN && ENV.WHATSAPP_WEBHOOK_VERIFY_TOKEN.length >= 16,
    'WHATSAPP_WEBHOOK_VERIFY_TOKEN must be configured in backend/.env'
  );

  // Set ephemeral Meta App Secret in-memory for signature verification tests if not set in .env
  if (!ENV.WHATSAPP_APP_SECRET) {
    ENV.WHATSAPP_APP_SECRET = 'ephemeral_test_meta_app_secret_for_verification';
  }

  await mongoose.connect(ENV.MONGO_URI);

  const app = createApp();
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const { port } = server.address() as { port: number };
  const baseUrl = `http://127.0.0.1:${port}/api/webhooks/whatsapp`;

  const runId = Date.now();
  const msgId = `wamid.test_msg_${runId}`;
  const statusId = `wamid.test_status_${runId}`;

  try {
    // 1. Valid verification token -> 200 plain text challenge
    const challenge = `challenge_${runId}`;
    const validGet = await fetch(
      `${baseUrl}?hub.mode=subscribe&hub.verify_token=${encodeURIComponent(
        ENV.WHATSAPP_WEBHOOK_VERIFY_TOKEN
      )}&hub.challenge=${encodeURIComponent(challenge)}`
    );
    const validBody = await validGet.text();
    assert.strictEqual(validGet.status, 200, `Expected 200, got ${validGet.status}`);
    assert.strictEqual(validBody, challenge);
    assert(validGet.headers.get('content-type')?.includes('text/plain'));
    console.log('[PASS] 1. GET valid verification token returned 200 plain-text challenge');

    // 2. Invalid verification token -> 403
    const invalidTokenGet = await fetch(
      `${baseUrl}?hub.mode=subscribe&hub.verify_token=wrong_token_123&hub.challenge=${challenge}`
    );
    assert.strictEqual(invalidTokenGet.status, 403);
    console.log('[PASS] 2. GET invalid verification token rejected (403)');

    // 3. Missing parameters / wrong hub.mode -> 403
    const missingChallengeGet = await fetch(
      `${baseUrl}?hub.mode=subscribe&hub.verify_token=${encodeURIComponent(
        ENV.WHATSAPP_WEBHOOK_VERIFY_TOKEN
      )}`
    );
    assert.strictEqual(missingChallengeGet.status, 403);

    const missingModeGet = await fetch(
      `${baseUrl}?hub.verify_token=${encodeURIComponent(
        ENV.WHATSAPP_WEBHOOK_VERIFY_TOKEN
      )}&hub.challenge=${challenge}`
    );
    assert.strictEqual(missingModeGet.status, 403);

    const emptyGet = await fetch(baseUrl);
    assert.strictEqual(emptyGet.status, 403);
    console.log('[PASS] 3. GET missing parameters rejected (403)');

    // Prepare realistic WhatsApp Cloud API webhook payload (incoming message + status update)
    const webhookPayload = JSON.stringify({
      object: 'whatsapp_business_account',
      entry: [
        {
          id: '1234567890',
          changes: [
            {
              field: 'messages',
              value: {
                messaging_product: 'whatsapp',
                messages: [
                  {
                    from: '919876543210',
                    id: msgId,
                    timestamp: String(Math.floor(runId / 1000)),
                    text: { body: 'Hello Bhomji Mart' },
                    type: 'text',
                  },
                ],
                statuses: [
                  {
                    id: statusId,
                    status: 'delivered',
                    timestamp: String(Math.floor(runId / 1000)),
                    recipient_id: '919876543210',
                  },
                ],
              },
            },
          ],
        },
      ],
    });

    // 4. POST missing X-Hub-Signature-256 -> 401
    const missingSigPost = await fetch(baseUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: webhookPayload,
    });
    assert.strictEqual(missingSigPost.status, 401);
    console.log('[PASS] 4. POST missing X-Hub-Signature-256 rejected (401)');

    // 5. POST invalid X-Hub-Signature-256 -> 401
    const invalidSigPost = await fetch(baseUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Hub-Signature-256': `sha256=${'0'.repeat(64)}`,
      },
      body: webhookPayload,
    });
    assert.strictEqual(invalidSigPost.status, 401);
    console.log('[PASS] 5. POST invalid X-Hub-Signature-256 rejected (401)');

    // 6. POST valid X-Hub-Signature-256 -> 200 & persisted idempotently
    const validHmac = crypto
      .createHmac('sha256', ENV.WHATSAPP_APP_SECRET)
      .update(webhookPayload, 'utf8')
      .digest('hex');

    const validPost = await fetch(baseUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Hub-Signature-256': `sha256=${validHmac}`,
      },
      body: webhookPayload,
    });
    const validPostJson = await validPost.json();
    assert.strictEqual(validPost.status, 200);
    assert.strictEqual(validPostJson.processed, 2);
    console.log('[PASS] 6. POST valid X-Hub-Signature-256 verified & processed 2 events (200)');

    // 7. Duplicate POST webhook event -> 200 idempotently (duplicates: 2, processed: 0)
    const dupPost = await fetch(baseUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Hub-Signature-256': `sha256=${validHmac}`,
      },
      body: webhookPayload,
    });
    const dupPostJson = await dupPost.json();
    assert.strictEqual(dupPost.status, 200);
    assert.strictEqual(dupPostJson.processed, 0);
    assert.strictEqual(dupPostJson.duplicates, 2);
    console.log('[PASS] 7. Duplicate webhook event handled idempotently (200)');

    console.log('\nALL 7 WHATSAPP WEBHOOK VERIFICATION TESTS PASSED!');
  } finally {
    await WebhookEvent.deleteMany({
      eventId: {
        $in: [
          `whatsapp:msg:${msgId}`,
          `whatsapp:status:${statusId}:delivered:${Math.floor(runId / 1000)}`,
        ],
      },
    });
    server.close();
    await mongoose.disconnect();
  }
}

main().catch((err) => {
  console.error('WhatsApp webhook verification failed:', err?.message || err);
  process.exit(1);
});
