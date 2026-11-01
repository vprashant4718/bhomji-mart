import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { requireAdmin } from '../middleware/role.js';
import {
  getAdminPromotions,
  getAdminPromotionById,
  createAdminPromotion,
  updateAdminPromotion,
  toggleAdminPromotionStatus,
  deleteAdminPromotion,
  getActiveStorePromotions,
  validateCustomerCoupon,
} from '../controllers/promotionController.js';

const router = Router();

// Public Customer endpoints
router.get('/active', getActiveStorePromotions);
router.post('/validate-coupon', validateCustomerCoupon);

// Admin Management endpoints
router.get('/admin', requireAuth, requireAdmin, getAdminPromotions);
router.get('/admin/:id', requireAuth, requireAdmin, getAdminPromotionById);
router.post('/admin', requireAuth, requireAdmin, createAdminPromotion);
router.put('/admin/:id', requireAuth, requireAdmin, updateAdminPromotion);
router.patch('/admin/:id/toggle', requireAuth, requireAdmin, toggleAdminPromotionStatus);
router.delete('/admin/:id', requireAuth, requireAdmin, deleteAdminPromotion);

export default router;
