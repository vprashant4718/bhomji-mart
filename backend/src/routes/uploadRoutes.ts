import { Router } from 'express';
import { uploadMiddleware, handleImageUpload } from '../controllers/uploadController.js';

const router = Router();

// POST /api/upload - Single image upload for categories & products
router.post('/', uploadMiddleware.single('image'), handleImageUpload);

export default router;
