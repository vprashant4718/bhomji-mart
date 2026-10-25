import { Router } from 'express';
import { getSettings } from '../controllers/settingsController.js';

const router = Router();

// Public: Get store settings and delivery rules
router.get('/', getSettings);

export default router;
