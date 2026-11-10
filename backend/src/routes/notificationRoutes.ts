import { Router } from 'express';
import {
  getCustomerNotifications,
  markCustomerNotificationAsRead,
} from '../controllers/notificationController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);

router.get('/', getCustomerNotifications);
router.patch('/:id/read', markCustomerNotificationAsRead);

export default router;
