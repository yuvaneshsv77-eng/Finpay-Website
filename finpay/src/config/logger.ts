/**
 * Winston Logger Configuration
 * Handles error logs, request logs, and transaction logs
 */

import winston from 'winston';
import path from 'path';
import fs from 'fs';

const logDir = process.env.LOG_DIR || 'logs';

// Create log directory if it doesn't exist
if (!fs.existsSync(logDir)) {
  fs.mkdirSync(logDir, { recursive: true });
}

const logLevel = process.env.LOG_LEVEL || 'info';

// Custom log format
const logFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.errors({ stack: true }),
  winston.format.json(),
  winston.format.prettyPrint()
);

// Console format for development
const consoleFormat = winston.format.combine(
  winston.format.colorize(),
  winston.format.timestamp({ format: 'HH:mm:ss' }),
  winston.format.printf(({ timestamp, level, message, ...meta }) => {
    const metaStr = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
    return `[${timestamp}] ${level}: ${message}${metaStr}`;
  })
);

export const logger = winston.createLogger({
  level: logLevel,
  format: logFormat,
  defaultMeta: { service: 'finpay' },
  transports: [
    // Error logs
    new winston.transports.File({
      filename: path.join(logDir, 'error.log'),
      level: 'error',
      maxsize: 10 * 1024 * 1024, // 10MB
      maxFiles: 5,
      tailable: true,
    }),
    // Combined logs
    new winston.transports.File({
      filename: path.join(logDir, 'combined.log'),
      maxsize: 20 * 1024 * 1024, // 20MB
      maxFiles: 10,
      tailable: true,
    }),
    // Transaction-specific logs
    new winston.transports.File({
      filename: path.join(logDir, 'transactions.log'),
      level: 'info',
      maxsize: 20 * 1024 * 1024,
      maxFiles: 30,
      tailable: true,
    }),
  ],
});

// Add console transport in development
if (process.env.NODE_ENV !== 'production') {
  logger.add(
    new winston.transports.Console({
      format: consoleFormat,
    })
  );
}

// Transaction-specific logger
export const transactionLogger = {
  log: (data: {
    type: string;
    transactionId?: string;
    walletId?: string;
    amount?: number;
    status?: string;
    userId?: string;
    [key: string]: unknown;
  }) => {
    logger.info('TRANSACTION_EVENT', { category: 'transaction', ...data });
  },
};

// Security logger
export const securityLogger = {
  log: (data: {
    event: string;
    userId?: string;
    ip?: string;
    [key: string]: unknown;
  }) => {
    logger.warn('SECURITY_EVENT', { category: 'security', ...data });
  },
};
