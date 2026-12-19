/**
 * Background Jobs - Cron Tasks & Queue Workers
 * Daily reports, cleanup tasks, transaction queue
 */

import cron from 'node-cron';
import Bull from 'bull';
import { prisma } from '../config/database';
import { config } from '../config';
import { logger } from '../config/logger';
import { TransactionStatus } from '../types/prisma-shim';
import { startOfDay, endOfDay } from '../utils/helpers';

// ===== TRANSACTION QUEUE =====
export const transactionQueue = new Bull('transactions', {
  redis: {
    host: config.redis.host,
    port: config.redis.port,
    password: config.redis.password,
    tls: config.redis.tls,
  },
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: 'exponential', delay: 2000 },
    removeOnComplete: 100,
    removeOnFail: 50,
  },
});

// Process transaction jobs
transactionQueue.process('process-transaction', async (job) => {
  const { transactionId } = job.data;
  logger.info(`Processing queued transaction: ${transactionId}`);

  const txn = await prisma.transaction.findUnique({ where: { id: transactionId } });
  if (!txn) {
    throw new Error(`Transaction ${transactionId} not found`);
  }

  // Additional processing logic (webhooks, notifications, etc.)
  logger.info(`Transaction ${transactionId} processed successfully`);
  return { success: true, transactionId };
});

transactionQueue.on('completed', (job) => {
  logger.info(`Job ${job.id} completed`, { type: job.name });
});

transactionQueue.on('failed', (job, err) => {
  logger.error(`Job ${job.id} failed`, { type: job.name, error: err.message });
});

// ===== EMAIL QUEUE =====
export const emailQueue = new Bull('emails', {
  redis: {
    host: config.redis.host,
    port: config.redis.port,
    password: config.redis.password,
    tls: config.redis.tls,
  },
});

emailQueue.process('send-email', async (job) => {
  const { to, subject, html } = job.data;
  logger.info(`Sending queued email to ${to}`);
  // Email sending logic here (delegated to emailService)
});

// ===== CRON JOBS =====

/**
 * Daily Report - Runs at 11:59 PM every day
 * Generates summary of the day's transactions
 */
export const dailyReportJob = cron.schedule(
  '59 23 * * *',
  async () => {
    logger.info('Running daily report cron job...');
    try {
      const today = new Date();
      const start = startOfDay(today);
      const end = endOfDay(today);

      const [totalTxns, completedTxns, failedTxns, revenue] = await Promise.all([
        prisma.transaction.count({ where: { createdAt: { gte: start, lte: end } } }),
        prisma.transaction.count({
          where: { status: TransactionStatus.COMPLETED, createdAt: { gte: start, lte: end } },
        }),
        prisma.transaction.count({
          where: { status: TransactionStatus.FAILED, createdAt: { gte: start, lte: end } },
        }),
        prisma.transaction.aggregate({
          _sum: { fee: true },
          where: { status: TransactionStatus.COMPLETED, createdAt: { gte: start, lte: end } },
        }),
      ]);

      const report = {
        date: today.toISOString().split('T')[0],
        totalTransactions: totalTxns,
        completedTransactions: completedTxns,
        failedTransactions: failedTxns,
        dailyRevenue: revenue._sum.fee?.toNumber() || 0,
        successRate: totalTxns > 0 ? ((completedTxns / totalTxns) * 100).toFixed(2) : '0',
      };

      logger.info('Daily report generated', report);
      // In production: send this to admin email, save to DB, push to analytics
    } catch (error) {
      logger.error('Daily report cron failed', { error });
    }
  } // Start manually
);

/**
 * Cleanup expired OTPs and reset tokens - Runs every hour
 */
export const cleanupJob = cron.schedule(
  '0 * * * *',
  async () => {
    logger.info('Running cleanup cron job...');
    try {
      const now = new Date();

      // Clear expired OTPs
      await prisma.user.updateMany({
        where: { otpExpiry: { lt: now }, otpCode: { not: null } },
        data: { otpCode: null, otpExpiry: null },
      });

      // Clear expired reset tokens
      await prisma.user.updateMany({
        where: { resetPasswordExpiry: { lt: now }, resetPasswordToken: { not: null } },
        data: { resetPasswordToken: null, resetPasswordExpiry: null },
      });

      logger.info('Cleanup job completed');
    } catch (error) {
  logger.error('Cleanup cron failed', {
    error: error instanceof Error
      ? {
          name: error.name,
          message: error.message,
          stack: error.stack,
        }
      : error,
  });
}
  }
);

/**
 * Mark stale PENDING transactions as FAILED - Runs every 30 minutes
 * Transactions pending for more than 1 hour are auto-failed
 */
export const staleTransactionJob = cron.schedule(
  '*/30 * * * *',
  async () => {
    logger.info('Running stale transaction check...');
    try {
      const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);

      const result = await prisma.transaction.updateMany({
        where: {
          status: TransactionStatus.PENDING,
          createdAt: { lt: oneHourAgo },
        },
        data: { status: TransactionStatus.FAILED },
      });

      if (result.count > 0) {
        logger.warn(`Marked ${result.count} stale transactions as FAILED`);
      }
    } catch (error) {
  logger.error('Stale transaction job failed', {
    error: error instanceof Error
      ? {
          name: error.name,
          message: error.message,
          stack: error.stack,
        }
      : error,
  });
}
  }
);

/**
 * Start all cron jobs
 */
export const startJobs = (): void => {
  dailyReportJob.start();
  cleanupJob.start();
  staleTransactionJob.start();
  logger.info('✅ Background jobs started');
};

/**
 * Stop all cron jobs (for graceful shutdown)
 */
export const stopJobs = (): void => {
  dailyReportJob.stop();
  cleanupJob.stop();
  staleTransactionJob.stop();
  logger.info('Background jobs stopped');
};
