import { Router } from 'express';
import { getHomepageFeed, getBuyAgainFeed } from '../controllers/homepageController.js';
import { getActiveBanners } from '../controllers/bannerController.js';
import { optionalAuth } from '../middleware/auth.js';

const router = Router();

// GET /api/homepage/feed - Complete optimized homepage merchandising feed
router.get('/feed', optionalAuth, getHomepageFeed);

// GET /api/homepage/banners - Active banners
router.get('/banners', getActiveBanners);

// GET /api/homepage/buy-again - Customer personalized past orders
router.get('/buy-again', optionalAuth, getBuyAgainFeed);

export default router;

