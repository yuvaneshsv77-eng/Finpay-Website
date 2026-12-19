/**
 * Centralized Configuration Module
 * All environment variables are validated and exported from here
 */

import dotenv from 'dotenv';
dotenv.config();

const requiredEnvVars = [
  'DATABASE_URL',
  'JWT_ACCESS_SECRET',
  'JWT_REFRESH_SECRET',
];

// Validate required environment variables
for (const envVar of requiredEnvVars) {
  if (!process.env[envVar]) {
    throw new Error(`Missing required environment variable: ${envVar}`);
  }
}

export const config = {
  app: {
    name: process.env.APP_NAME || 'FinPay',
    env: process.env.NODE_ENV || 'development',
    port: parseInt(process.env.PORT || '3000', 10),
    url: process.env.APP_URL || 'http://localhost:3000',
    isDev: process.env.NODE_ENV === 'development',
    isProd: process.env.NODE_ENV === 'production',
  },

  db: {
    url: process.env.DATABASE_URL!,
  },

  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET!,
    refreshSecret: process.env.JWT_REFRESH_SECRET!,
    accessExpiry: process.env.JWT_ACCESS_EXPIRY || '15m',
    refreshExpiry: process.env.JWT_REFRESH_EXPIRY || '7d',
  },

  redis: (() => {
    const u = process.env.REDIS_URL ? new URL(process.env.REDIS_URL) : null;
    return {
      host: u ? u.hostname : process.env.REDIS_HOST || 'localhost',
      port: u ? parseInt(u.port || '6379', 10) : parseInt(process.env.REDIS_PORT || '6379', 10),
      password: u ? decodeURIComponent(u.password) || undefined : process.env.REDIS_PASSWORD || undefined,
      db: parseInt(process.env.REDIS_DB || '0', 10),
      tls: u?.protocol === 'rediss:' ? {} : undefined,
    };
  })(),

  features: {
    otpThreshold: parseFloat(process.env.OTP_THRESHOLD || '1000'),
    otpDemoMode: process.env.OTP_DEMO_MODE === 'true',
    razorpayKeyId: process.env.RAZORPAY_KEY_ID || '',
    razorpayKeySecret: process.env.RAZORPAY_KEY_SECRET || '',
  },

  email: {
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT || '587', 10),
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.EMAIL_FROM || 'noreply@finpay.com',
  },

  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000', 10),
    max: parseInt(process.env.RATE_LIMIT_MAX || '100', 10),
  },

  transaction: {
    maxAmount: parseFloat(process.env.MAX_TRANSFER_AMOUNT || '50000'),
    minAmount: parseFloat(process.env.MIN_TRANSFER_AMOUNT || '0.01'),
    feePercent: parseFloat(process.env.TRANSACTION_FEE_PERCENT || '0.5'),
  },

  security: {
    bcryptRounds: parseInt(process.env.BCRYPT_ROUNDS || '12', 10),
    otpExpiryMinutes: parseInt(process.env.OTP_EXPIRY_MINUTES || '10', 10),
  },

  logging: {
    level: process.env.LOG_LEVEL || 'info',
    dir: process.env.LOG_DIR || 'logs',
  },
} as const;
