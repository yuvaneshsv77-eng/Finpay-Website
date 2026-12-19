/**
 * FinPay Server Entry Point
 * Starts the HTTP server and connects to all external services
 */

import 'dotenv/config';
import http from 'http';
import app from './app';
import { config } from './config';
import { logger } from './config/logger';
import { connectDatabase, disconnectDatabase } from './config/database';
import { redisClient } from './config/redis';
import { startJobs, stopJobs } from './jobs';

const server = http.createServer(app);

// ===== STARTUP =====
const start = async (): Promise<void> => {
  try {
    logger.info(`🚀 Starting ${config.app.name} server...`);

    // Connect to database
    await connectDatabase();

    // Promote the registered account matching ADMIN_EMAIL to ADMIN
    if (process.env.ADMIN_EMAIL) {
      const { prisma } = await import('./config/database');
      const r = await prisma.user.updateMany({
        where: { email: process.env.ADMIN_EMAIL }, data: { role: 'ADMIN' },
      });
      if (r.count) logger.info('Admin role granted to ADMIN_EMAIL');
    }

    // Start HTTP server
    server.listen(config.app.port, () => {
      logger.info(`✅ Server running on port ${config.app.port}`);
      logger.info(`📍 Environment: ${config.app.env}`);
      logger.info(`📖 API Docs: ${config.app.url}/api/docs`);
      logger.info(`❤️  Health: ${config.app.url}/api/health`);
    });

    // Start background jobs
    startJobs();

    logger.info('✅ All services started successfully');
  } catch (error) {
    logger.error('❌ Failed to start server', { error });
    process.exit(1);
  }
};

// ===== GRACEFUL SHUTDOWN =====
const shutdown = async (signal: string): Promise<void> => {
  logger.info(`Received ${signal}. Starting graceful shutdown...`);

  // Stop accepting new connections
  server.close(async () => {
    logger.info('HTTP server closed');

    try {
      // Stop background jobs
      stopJobs();

      // Disconnect from database
      await disconnectDatabase();

      // Disconnect from Redis
      await redisClient.quit();
      logger.info('Redis disconnected');

      logger.info('✅ Graceful shutdown complete');
      process.exit(0);
    } catch (error) {
      logger.error('Error during shutdown', { error });
      process.exit(1);
    }
  });

  // Force exit after 30 seconds
  setTimeout(() => {
    logger.error('Forced shutdown after timeout');
    process.exit(1);
  }, 30_000);
};

// Handle process signals
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason: Error) => {
  logger.error('Unhandled Promise Rejection', {
    message: reason.message,
    stack: reason.stack,
  });
  // Don't exit — let the process continue but alert
});

// Handle uncaught exceptions (these ARE fatal)
process.on('uncaughtException', (error: Error) => {
  logger.error('Uncaught Exception — shutting down', {
    message: error.message,
    stack: error.stack,
  });
  process.exit(1);
});
const PORT = process.env.PORT || 10000;
start();
