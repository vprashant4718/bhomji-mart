import { Router } from 'express';
import {
  getProducts,
  getProductByIdOrSlug,
  searchProducts,
  getSearchSuggestions,
  getTrendingSearchesHandler,
} from '../controllers/productController.js';

const router = Router();

// Dedicated Intelligent Search Routes (Placed before /:idOrSlug to prevent route collision)
router.get('/search', searchProducts);
router.get('/search/suggestions', getSearchSuggestions);
router.get('/search/trending', getTrendingSearchesHandler);

// Public: Get products catalog with search, filtering and pagination
router.get('/', getProducts);

// Public: Get single product by id or slug
router.get('/:idOrSlug', getProductByIdOrSlug);

export default router;
