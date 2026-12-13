import http from 'http';
import { createApp } from './app.js';
import { connectDB } from './config/db.js';
import { ENV } from './config/env.js';
import { initCatalogSearchMetadata } from './services/catalogSearchInit.js';
import { initSocketServer } from './services/socketService.js';

const startServer = async () => {
  try {
    // 1. Connect Database
    await connectDB();

    // 2. Initialize Catalog Search Metadata and Synonyms (Idempotent)
    await initCatalogSearchMetadata();

    // 3. Initialize App & Socket.IO on shared HTTP server
    const app = createApp();
    const httpServer = http.createServer(app);
    initSocketServer(httpServer);

    // 4. Listen on Port (bind 0.0.0.0 for containerized / Render environments)
    const server = httpServer.listen(ENV.PORT, '0.0.0.0', () => {
      console.log(`
======================================================
  🛒  BHOMJI MART BACKEND SERVICE STARTED
======================================================
  📡 API Port:        ${ENV.PORT}
  🌍 Environment:     ${ENV.NODE_ENV}
  🔗 API Health:      http://localhost:${ENV.PORT}/api/health
  👥 Client URL:      ${ENV.CLIENT_URL}
  🛡️ Admin URL:       ${ENV.ADMIN_URL}
======================================================
      `);
    });

    // Handle graceful shutdown
    const handleShutdown = (signal: string) => {
      console.log(`\n[Server] ${signal} signal received. Closing HTTP server gracefully...`);
      server.close(() => {
        console.log('[Server] HTTP server closed.');
        process.exit(0);
      });
    };

    process.on('SIGINT', () => handleShutdown('SIGINT'));
    process.on('SIGTERM', () => handleShutdown('SIGTERM'));
  } catch (error) {
    console.error('[Server] Fatal startup error:', error);
    process.exit(1);
  }
};

startServer();
