import { Router } from 'express';
import { uploadMiddleware, handleImageUpload } from '../controllers/uploadController.js';
import { requireAuth } from '../middleware/auth.js';
import { requireAdmin } from '../middleware/role.js';

const router = Router();

// POST /api/upload - Single image upload for categories, products & banners (Protected: Admin Only)
router.post('/', requireAuth, requireAdmin, uploadMiddleware.single('image'), handleImageUpload);

export default router;
