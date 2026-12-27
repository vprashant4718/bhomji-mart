import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { requireAdmin } from '../middleware/role.js';
import { validateRequest } from '../middleware/validate.js';
import {
  getAdminCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} from '../controllers/categoryController.js';
import {
  getAdminProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  updateStock,
} from '../controllers/productController.js';
import {
  getAdminOrders,
  updateOrderStatus,
} from '../controllers/orderController.js';
import { updateSettings } from '../controllers/settingsController.js';
import {
  getNotifications,
  markAsRead,
} from '../controllers/notificationController.js';
import {
  getAdminPromotions,
  getAdminPromotionById,
  createAdminPromotion,
  updateAdminPromotion,
  toggleAdminPromotionStatus,
  deleteAdminPromotion,
} from '../controllers/promotionController.js';
import {
  getAdminBanners,
  getAdminBannerById,
  createAdminBanner,
  updateAdminBanner,
  toggleAdminBannerStatus,
  deleteAdminBanner,
} from '../controllers/bannerController.js';
import {
  createCategorySchema,
  updateCategorySchema,
  createProductSchema,
  updateProductSchema,
  updateStockSchema,
} from '../validations/catalogValidation.js';
import {
  createBannerSchema,
  updateBannerSchema,
} from '../validations/bannerValidation.js';
import {
  createPromotionSchema,
  updatePromotionSchema,
} from '../validations/promotionValidation.js';
import { updateOrderStatusSchema } from '../validations/orderValidation.js';
import { updateSettingsSchema } from '../validations/settingsValidation.js';

import {
  getDashboardStats,
  getAdminCustomers,
  getAdminPayments,
  reconcileAdminPayment,
} from '../controllers/adminController.js';

const router = Router();

// Protect ALL routes under /api/admin with JWT auth + Admin role
router.use(requireAuth, requireAdmin);

// Operations Telemetry & Dashboard Stats
router.get('/stats', getDashboardStats);

// Customer Directory
router.get('/customers', getAdminCustomers);

// Payments & Reconciliation
router.get('/payments', getAdminPayments);
router.post('/payments/:id/reconcile', reconcileAdminPayment);

// Category Management
router.get('/categories', getAdminCategories);
router.post('/categories', validateRequest(createCategorySchema), createCategory);
router.put('/categories/:id', validateRequest(updateCategorySchema), updateCategory);
router.delete('/categories/:id', deleteCategory);

// Product & Inventory Management
router.get('/products', getAdminProducts);
router.post('/products', validateRequest(createProductSchema), createProduct);
router.put('/products/:id', validateRequest(updateProductSchema), updateProduct);
router.delete('/products/:id', deleteProduct);
router.patch('/products/:id/stock', validateRequest(updateStockSchema), updateStock);

// Order Management
router.get('/orders', getAdminOrders);
router.patch('/orders/:id/status', validateRequest(updateOrderStatusSchema), updateOrderStatus);

// Store Settings
router.put('/settings', validateRequest(updateSettingsSchema), updateSettings);

// Promotions & Discounts (Blinkit-style Campaigns & Coupons)
router.get('/promotions', getAdminPromotions);
router.get('/promotions/:id', getAdminPromotionById);
router.post('/promotions', validateRequest(createPromotionSchema), createAdminPromotion);
router.put('/promotions/:id', validateRequest(updatePromotionSchema), updateAdminPromotion);
router.patch('/promotions/:id/toggle', toggleAdminPromotionStatus);
router.delete('/promotions/:id', deleteAdminPromotion);

// Homepage Hero & Promo Banners
router.get('/banners', getAdminBanners);
router.get('/banners/:id', getAdminBannerById);
router.post('/banners', validateRequest(createBannerSchema), createAdminBanner);
router.put('/banners/:id', validateRequest(updateBannerSchema), updateAdminBanner);
router.patch('/banners/:id/toggle', toggleAdminBannerStatus);
router.delete('/banners/:id', deleteAdminBanner);

// Notifications
router.get('/notifications', getNotifications);
router.patch('/notifications/:id/read', markAsRead);

export default router;
