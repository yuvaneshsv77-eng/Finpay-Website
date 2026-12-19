/**
 * Rate Limiter Middleware
 * Uses Redis-backed rate limiting to prevent abuse
 */

import rateLimit from 'express-rate-limit';
import { Request, Response } from 'express';
import { config } from '../config';
import { logger } from '../config/logger';

const createLimiter = (windowMs: number, max: number, message: string) =>
  rateLimit({
    windowMs,
    max,
    message: { success: false, message, error: 'RATE_LIMIT_EXCEEDED' },
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req: Request, res: Response) => {
      logger.warn('Rate limit exceeded', { ip: req.ip, path: req.path });
      res.status(429).json({ success: false, message, error: 'RATE_LIMIT_EXCEEDED' });
    },
  });

// General API rate limiter
export const apiLimiter = createLimiter(
  config.rateLimit.windowMs,
  config.rateLimit.max,
  'Too many requests. Please try again later.'
);

// Strict limiter for auth endpoints
export const authLimiter = createLimiter(
  15 * 60 * 1000, // 15 minutes
  10,             // 10 attempts
  'Too many login attempts. Please wait 15 minutes.'
);

// Transaction limiter
export const transactionLimiter = createLimiter(
  60 * 1000,  // 1 minute
  10,         // 10 transactions per minute
  'Too many transactions. Please slow down.'
);

// Strict limiter for password reset
export const passwordResetLimiter = createLimiter(
  60 * 60 * 1000, // 1 hour
  3,
  'Too many password reset attempts. Try again in 1 hour.'
);
