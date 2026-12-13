import express, { Router } from 'express';
import { handleRazorpayWebhook } from '../controllers/webhookController.js';

const router = Router();

// Preserve exact raw HTTP request body before JSON parsing for HMAC signature verification
router.post(
  '/razorpay',
  express.raw({ type: 'application/json', limit: '2mb' }),
  handleRazorpayWebhook
);

export default router;
