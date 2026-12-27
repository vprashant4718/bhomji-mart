import { Router } from 'express';
import {
  createRazorpayOrderEndpoint,
  verifyRazorpayPaymentEndpoint,
  markPaymentFailedEndpoint,
  getOrReconcilePaymentStatusEndpoint,
} from '../controllers/paymentController.js';
import { requireAuth } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validate.js';
import {
  createPaymentOrderSchema,
  verifyPaymentSchema,
  markPaymentFailedSchema,
} from '../validations/orderValidation.js';

const router = Router();

// Primary endpoints
router.post('/create-order', requireAuth, validateRequest(createPaymentOrderSchema), createRazorpayOrderEndpoint);
router.post('/verify', requireAuth, validateRequest(verifyPaymentSchema), verifyRazorpayPaymentEndpoint);
router.post('/mark-failed', requireAuth, validateRequest(markPaymentFailedSchema), markPaymentFailedEndpoint);
router.get('/status/:orderId', requireAuth, getOrReconcilePaymentStatusEndpoint);
router.post('/reconcile/:orderId', requireAuth, getOrReconcilePaymentStatusEndpoint);

// Backward-compatible aliases
router.post('/razorpay/create-order', requireAuth, validateRequest(createPaymentOrderSchema), createRazorpayOrderEndpoint);
router.post('/razorpay/verify', requireAuth, validateRequest(verifyPaymentSchema), verifyRazorpayPaymentEndpoint);

export default router;
