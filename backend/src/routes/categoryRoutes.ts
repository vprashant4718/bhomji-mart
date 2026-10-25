import { Router } from 'express';
import { getCategories } from '../controllers/categoryController.js';

const router = Router();

// Public: Get active categories
router.get('/', getCategories);

export default router;
