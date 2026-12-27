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
import { stripDangerousKeys } from './utils/sanitize.js';

export const isOriginAllowed = (origin?: string): boolean => {
  if (!origin) return true; // Non-browser clients (curl, mobile, server-to-server)
  const rawOrigins = [
    ...(ENV.CLIENT_URL ? ENV.CLIENT_URL.split(',') : []),
    ...(ENV.ADMIN_URL ? ENV.ADMIN_URL.split(',') : []),
    ...(ENV.NODE_ENV !== 'production' ? ['http://localhost:3000', 'http://localhost:5173'] : []),
  ];
  const allowedOrigins = rawOrigins
    .map((url) => url.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  const normalizedOrigin = origin.trim().replace(/\/+$/, '');

  if (allowedOrigins.includes(normalizedOrigin) || normalizedOrigin.endsWith('.onrender.com')) {
    return true;
  }

  if (
    ENV.NODE_ENV !== 'production' &&
    (normalizedOrigin.includes('localhost') || normalizedOrigin.includes('127.0.0.1'))
  ) {
    return true;
  }

  return false;
};

export const createApp = (): Application => {
  const app = express();

  // Trust first reverse proxy (Render/Nginx) for accurate rate-limit IP detection
  app.set('trust proxy', 1);

  // Security headers
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  // Strict CORS configuration for Frontend, Admin Panel, and Render Cloud URLs
  app.use(
    cors({
      origin: (origin, callback) => {
        if (isOriginAllowed(origin)) {
          return callback(null, true);
        }
        const corsErr: any = new Error('Not allowed by CORS');
        corsErr.statusCode = 403;
        return callback(corsErr);
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Client-App'],
    })
  );

  // Mount webhook routes BEFORE global JSON parser to preserve raw body for signature verification
  app.use('/api/webhooks', webhookRoutes);

  // Request body and cookie parsing
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));
  app.use(cookieParser());

  // Sanitize request body & query against NoSQL operator injection ($) and prototype pollution
  app.use((req: Request, _res: Response, next) => {
    if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
      req.body = stripDangerousKeys(req.body);
    }
    if (req.query && typeof req.query === 'object') {
      const sanitizedQuery = stripDangerousKeys(req.query);
      for (const key of Object.keys(req.query)) {
        if (!(key in sanitizedQuery)) {
          delete req.query[key];
        }
      }
    }
    next();
  });

  // CSRF Origin validation for state-changing browser requests using cookies
  app.use('/api', (req: Request, res: Response, next) => {
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
      return next();
    }
    const origin = req.headers.origin;
    if (origin && !isOriginAllowed(origin)) {
      res.status(403).json({
        success: false,
        message: 'Cross-origin state-changing request rejected.',
      });
      return;
    }
    return next();
  });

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
