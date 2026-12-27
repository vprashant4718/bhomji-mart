import crypto from 'crypto';
import { Request, Response } from 'express';
import { ENV } from '../config/env.js';
import { WebhookEvent } from '../models/WebhookEvent.js';

/**
 * Constant-time string comparison for verify tokens and HMAC hex digests.
 */
const timingSafeEqualStr = (a: string, b: string): boolean => {
  if (!a || !b) return false;
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
};

/**
 * Verifies Meta's `X-Hub-Signature-256` header (`sha256=<hex>`) against the raw body.
 */
export const verifyMetaHubSignature = (
  rawBody: Buffer,
  signatureHeader: string,
  appSecret: string
): boolean => {
  if (!Buffer.isBuffer(rawBody) || !signatureHeader || !appSecret) {
    return false;
  }

  const trimmedHeader = signatureHeader.trim();
  if (!trimmedHeader.startsWith('sha256=')) {
    return false;
  }

  const receivedHex = trimmedHeader.slice(7).toLowerCase();
  if (!/^[a-f0-9]{64}$/.test(receivedHex)) {
    return false;
  }

  const expectedHex = crypto
    .createHmac('sha256', appSecret)
    .update(rawBody)
    .digest('hex');

  return timingSafeEqualStr(expectedHex, receivedHex);
};

/**
 * GET /api/webhooks/whatsapp
 * Meta WhatsApp Cloud API webhook verification challenge handler.
 */
export const verifyWhatsappWebhook = (req: Request, res: Response): void => {
  const mode = typeof req.query['hub.mode'] === 'string' ? req.query['hub.mode'] : '';
  const verifyToken =
    typeof req.query['hub.verify_token'] === 'string' ? req.query['hub.verify_token'] : '';
  const challenge =
    typeof req.query['hub.challenge'] === 'string' ? req.query['hub.challenge'] : '';

  const expectedToken = ENV.WHATSAPP_WEBHOOK_VERIFY_TOKEN?.trim();

  if (
    !expectedToken ||
    expectedToken === 'your_unique_random_secret' ||
    mode !== 'subscribe' ||
    !challenge ||
    !timingSafeEqualStr(verifyToken, expectedToken)
  ) {
    console.warn('[WhatsApp Webhook] Verification failed (invalid mode, missing challenge, or token mismatch)');
    res.status(403).send('Forbidden');
    return;
  }

  console.info('[WhatsApp Webhook] Verification challenge succeeded');
  res.status(200).type('text/plain').send(challenge);
};

/**
 * POST /api/webhooks/whatsapp
 * Receives WhatsApp Cloud API message & status events with HMAC-SHA256 verification.
 */
export const handleWhatsappWebhook = async (req: Request, res: Response): Promise<void> => {
  const appSecret = ENV.WHATSAPP_APP_SECRET?.trim();
  if (!appSecret || appSecret === 'your_meta_app_secret') {
    console.error('[WhatsApp Webhook] App Secret not configured');
    res.status(503).json({
      success: false,
      message: 'WhatsApp webhook App Secret is not configured on the server.',
    });
    return;
  }

  const signature = req.headers['x-hub-signature-256'];
  const rawBody = req.body;

  if (!Buffer.isBuffer(rawBody) || typeof signature !== 'string' || !signature) {
    res.status(401).json({
      success: false,
      message: 'Missing raw payload or X-Hub-Signature-256 header.',
    });
    return;
  }

  if (!verifyMetaHubSignature(rawBody, signature, appSecret)) {
    console.warn('[WhatsApp Webhook] Rejected request with invalid X-Hub-Signature-256');
    res.status(401).json({
      success: false,
      message: 'Invalid webhook signature.',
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

  if (payload?.object !== 'whatsapp_business_account') {
    res.status(200).json({ success: true, ignored: true });
    return;
  }

  const entries: any[] = Array.isArray(payload.entry) ? payload.entry : [];
  let processedCount = 0;
  let duplicateCount = 0;

  for (const entry of entries) {
    const changes: any[] = Array.isArray(entry?.changes) ? entry.changes : [];
    for (const change of changes) {
      if (change?.field !== 'messages') continue;
      const value = change?.value || {};

      // 1. Handle incoming messages safely (no PII / OTP / message body logged)
      const messages: any[] = Array.isArray(value.messages) ? value.messages : [];
      for (const msg of messages) {
        const msgId = String(msg?.id || '').trim();
        if (!msgId) continue;

        const eventId = `whatsapp:msg:${msgId}`;
        try {
          await WebhookEvent.create({
            eventId,
            event: 'whatsapp.message.received',
            status: 'processed',
            processedAt: new Date(),
            payloadSummary: {
              messageId: msgId,
              type: msg?.type || 'unknown',
              timestamp: msg?.timestamp,
            },
          });
          processedCount++;
          console.info(
            `[WhatsApp Webhook] Accepted incoming message event (id=${msgId}, type=${msg?.type || 'unknown'})`
          );
        } catch (err: any) {
          if (err?.code === 11000) {
            duplicateCount++;
          } else {
            console.error('[WhatsApp Webhook] Failed to persist message event');
          }
        }
      }

      // 2. Handle message delivery/read status events safely
      const statuses: any[] = Array.isArray(value.statuses) ? value.statuses : [];
      for (const st of statuses) {
        const stId = String(st?.id || '').trim();
        const stState = String(st?.status || '').trim();
        const stTs = String(st?.timestamp || '').trim();
        if (!stId || !stState) continue;

        const eventId = `whatsapp:status:${stId}:${stState}:${stTs}`;
        try {
          await WebhookEvent.create({
            eventId,
            event: `whatsapp.message.${stState}`,
            status: 'processed',
            processedAt: new Date(),
            payloadSummary: {
              messageId: stId,
              status: stState,
              timestamp: stTs,
            },
          });
          processedCount++;
          console.info(
            `[WhatsApp Webhook] Accepted status event (id=${stId}, status=${stState})`
          );
        } catch (err: any) {
          if (err?.code === 11000) {
            duplicateCount++;
          } else {
            console.error('[WhatsApp Webhook] Failed to persist status event');
          }
        }
      }
    }
  }

  // Acknowledge promptly with HTTP 200 per Meta Cloud API spec
  res.status(200).json({
    success: true,
    processed: processedCount,
    duplicates: duplicateCount,
  });
};
