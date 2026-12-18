/**
 * Prisma Database Client - Singleton Pattern
 */

import { PrismaClient } from '../types/prisma-shim';
import { logger } from './logger';
import { config } from './index';

// eslint-disable-next-line no-var
declare global { var __prisma: any | undefined; }

export const prisma: any = global.__prisma ?? new PrismaClient();

if (config.app.isDev) {
  global.__prisma = prisma;
}

export const connectDatabase = async (): Promise<void> => {
  try {
    if (typeof prisma.$connect === 'function') await prisma.$connect();
    logger.info('✅ Database connected successfully');
  } catch (error) {
    logger.error('❌ Database connection failed', { error });
    process.exit(1);
  }
};

export const disconnectDatabase = async (): Promise<void> => {
  if (typeof prisma.$disconnect === 'function') await prisma.$disconnect();
  logger.info('Database disconnected');
};
