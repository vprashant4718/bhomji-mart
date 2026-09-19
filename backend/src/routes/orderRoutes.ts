import { Router } from 'express';
import {
  validatePincode,
  getCheckoutSummary,
  createOrder,
  getMyOrders,
  getOrderById,
} from '../controllers/orderController.js';
import { requireAuth } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validate.js';
import {
  pincodeSchema,
  checkoutSummarySchema,
  createOrderSchema,
} from '../validations/orderValidation.js';

const router = Router();

// Public / Guest check endpoints
router.post('/validate-pincode', validateRequest(pincodeSchema), validatePincode);
router.post('/checkout-summary', validateRequest(checkoutSummarySchema), getCheckoutSummary);

// Protected Customer endpoints
router.post('/', requireAuth, validateRequest(createOrderSchema), createOrder);
router.get('/my-orders', requireAuth, getMyOrders);
router.get('/:id', requireAuth, getOrderById);

export default router;
