import { Router } from 'express';
import {
  createRazorpayOrderEndpoint,
  verifyRazorpayPaymentEndpoint,
  markPaymentFailedEndpoint,
  getOrReconcilePaymentStatusEndpoint,
} from '../controllers/paymentController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

// Primary endpoints
router.post('/create-order', requireAuth, createRazorpayOrderEndpoint);
router.post('/verify', requireAuth, verifyRazorpayPaymentEndpoint);
router.post('/mark-failed', requireAuth, markPaymentFailedEndpoint);
router.get('/status/:orderId', requireAuth, getOrReconcilePaymentStatusEndpoint);
router.post('/reconcile/:orderId', requireAuth, getOrReconcilePaymentStatusEndpoint);

// Backward-compatible aliases
router.post('/razorpay/create-order', requireAuth, createRazorpayOrderEndpoint);
router.post('/razorpay/verify', requireAuth, verifyRazorpayPaymentEndpoint);

export default router;
