import { Router } from 'express';
import { getProducts, getProductByIdOrSlug } from '../controllers/productController.js';

const router = Router();

// Public: Get products catalog with search, filtering and pagination
router.get('/', getProducts);

// Public: Get single product by id or slug
router.get('/:idOrSlug', getProductByIdOrSlug);

export default router;
