import express, { Application, Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import mongoose from 'mongoose';
import { ENV } from './config/env.js';
import { errorHandler } from './middleware/errorHandler.js';
import { apiLimiter } from './middleware/rateLimiter.js';
import apiRouter from './routes/index.js';
import webhookRoutes from './routes/webhookRoutes.js';

export const createApp = (): Application => {
  const app = express();

  // Security headers
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  // CORS configuration for Frontend, Admin Panel, and Render Cloud URLs
  const rawOrigins = [
    ...(ENV.CLIENT_URL ? ENV.CLIENT_URL.split(',') : []),
    ...(ENV.ADMIN_URL ? ENV.ADMIN_URL.split(',') : []),
    'http://localhost:3000',
    'http://localhost:5173',
  ];
  const allowedOrigins = rawOrigins
    .map((url) => url.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  app.use(
    cors({
      origin: (origin, callback) => {
        // Allow requests with no origin (e.g. mobile apps, curl, server-to-server)
        if (!origin) {
          return callback(null, true);
        }

        const normalizedOrigin = origin.trim().replace(/\/+$/, '');

        // Allow explicitly configured origins, local development, and Render domains
        if (
          allowedOrigins.includes(normalizedOrigin) ||
          normalizedOrigin.endsWith('.onrender.com') ||
          normalizedOrigin.includes('localhost') ||
          normalizedOrigin.includes('127.0.0.1')
        ) {
          return callback(null, true);
        }

        // Allow during staging/development
        return callback(null, true);
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    })
  );

  // Mount webhook routes BEFORE global JSON parser to preserve raw body for signature verification
  app.use('/api/webhooks', webhookRoutes);

  // Request body and cookie parsing
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));
  app.use(cookieParser());

  // Logging
  if (ENV.NODE_ENV !== 'test') {
    app.use(morgan('dev'));
  }

  // Health check endpoint
  app.get('/api/health', (_req: Request, res: Response) => {
    const dbStatusMap: Record<number, string> = {
      0: 'disconnected',
      1: 'connected',
      2: 'connecting',
      3: 'disconnecting',
    };
    const dbState = dbStatusMap[mongoose.connection.readyState] || 'unknown';

    res.status(200).json({
      success: true,
      message: 'Bhomji Mart Grocery API is operating smoothly',
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
      database: dbState,
      environment: ENV.NODE_ENV,
      version: '1.0.0',
    });
  });

  // Mount API modules with rate limiting
  app.use('/api', apiLimiter, apiRouter);


  // 404 Route Not Found
  app.use((req: Request, res: Response) => {
    res.status(404).json({
      success: false,
      message: `Route not found: ${req.method} ${req.originalUrl}`,
    });
  });

  // Centralized Error Handler
  app.use(errorHandler);

  return app;
};
