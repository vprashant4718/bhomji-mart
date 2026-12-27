import express, { Router } from 'express';
import { handleRazorpayWebhook } from '../controllers/webhookController.js';
import {
  verifyWhatsappWebhook,
  handleWhatsappWebhook,
} from '../controllers/whatsappWebhookController.js';

const router = Router();

// Preserve exact raw HTTP request body before JSON parsing for HMAC signature verification
router.post(
  '/razorpay',
  express.raw({ type: 'application/json', limit: '2mb' }),
  handleRazorpayWebhook
);

// Meta WhatsApp Cloud API Webhooks
router.get('/whatsapp', verifyWhatsappWebhook);
router.post(
  '/whatsapp',
  express.raw({ type: 'application/json', limit: '2mb' }),
  handleWhatsappWebhook
);

export default router;
