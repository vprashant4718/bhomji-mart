import { Router } from 'express';
import authRoutes from './authRoutes.js';
import addressRoutes from './addressRoutes.js';
import categoryRoutes from './categoryRoutes.js';
import productRoutes from './productRoutes.js';
import orderRoutes from './orderRoutes.js';
import paymentRoutes from './paymentRoutes.js';
import settingsRoutes from './settingsRoutes.js';
import adminRoutes from './adminRoutes.js';
import uploadRoutes from './uploadRoutes.js';
import notificationRoutes from './notificationRoutes.js';
import promotionRoutes from './promotionRoutes.js';
import homepageRoutes from './homepageRoutes.js';
import locationRoutes from './locationRoutes.js';

const apiRouter = Router();

apiRouter.use('/auth', authRoutes);
apiRouter.use('/addresses', addressRoutes);
apiRouter.use('/categories', categoryRoutes);
apiRouter.use('/products', productRoutes);
apiRouter.use('/orders', orderRoutes);
apiRouter.use('/payments', paymentRoutes);
apiRouter.use('/settings', settingsRoutes);
apiRouter.use('/admin', adminRoutes);
apiRouter.use('/upload', uploadRoutes);
apiRouter.use('/notifications', notificationRoutes);
apiRouter.use('/promotions', promotionRoutes);
apiRouter.use('/homepage', homepageRoutes);
apiRouter.use('/location', locationRoutes);

export default apiRouter;
