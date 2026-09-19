import { Router } from 'express';
import {
  createRazorpayOrderEndpoint,
  verifyRazorpayPaymentEndpoint,
} from '../controllers/paymentController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.post('/razorpay/create-order', requireAuth, createRazorpayOrderEndpoint);
router.post('/razorpay/verify', requireAuth, verifyRazorpayPaymentEndpoint);

export default router;
