/**
 * General Helper Utilities
 */

import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import crypto from 'crypto';
import { config } from '../config';

/**
 * Hash a password with bcrypt
 */
export const hashPassword = async (password: string): Promise<string> => {
  return bcrypt.hash(password, config.security.bcryptRounds);
};

/**
 * Compare plain password with hash
 */
export const comparePassword = async (
  plain: string,
  hash: string
): Promise<boolean> => {
  return bcrypt.compare(plain, hash);
};

/**
 * Generate a UUID v4
 */
export const generateUUID = (): string => uuidv4();

/**
 * Generate a cryptographically secure OTP
 */
export const generateOTP = (length = 6): string => {
  const digits = '0123456789';
  let otp = '';
  for (let i = 0; i < length; i++) {
    otp += digits[Math.floor(Math.random() * 10)];
  }
  return otp;
};

/**
 * Generate a secure random token for email verification / password reset
 */
export const generateSecureToken = (): string => {
  return crypto.randomBytes(32).toString('hex');
};

/**
 * Generate a virtual bank account number
 */
export const generateVirtualAccountNumber = (): string => {
  const prefix = 'FP';
  const timestamp = Date.now().toString().slice(-8);
  const random = Math.floor(Math.random() * 10000)
    .toString()
    .padStart(4, '0');
  return `${prefix}${timestamp}${random}`;
};

/**
 * Generate a unique reference ID for transactions
 */
export const generateReferenceId = (): string => {
  const prefix = 'TXN';
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substring(2, 7).toUpperCase();
  return `${prefix}-${timestamp}-${random}`;
};

/**
 * Calculate transaction fee
 */
export const calculateFee = (amount: number): number => {
  const fee = (amount * config.transaction.feePercent) / 100;
  return Math.round(fee * 100) / 100; // Round to 2 decimal places
};

/**
 * Format currency amount
 */
export const formatCurrency = (amount: number, currency = 'USD'): string => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
  }).format(amount);
};

/**
 * Check if token is expired
 */
export const isTokenExpired = (expiry: Date): boolean => {
  return new Date() > new Date(expiry);
};

/**
 * Add minutes to a date
 */
export const addMinutes = (date: Date, minutes: number): Date => {
  return new Date(date.getTime() + minutes * 60 * 1000);
};

/**
 * Add days to a date
 */
export const addDays = (date: Date, days: number): Date => {
  return new Date(date.getTime() + days * 24 * 60 * 60 * 1000);
};

/**
 * Sanitize user object (remove sensitive fields)
 */
export const sanitizeUser = (user: Record<string, unknown>): Record<string, unknown> => {
  const {
    password,
    refreshToken,
    emailVerifyToken,
    resetPasswordToken,
    resetPasswordExpiry,
    otpCode,
    otpExpiry,
    ...sanitized
  } = user;
  return sanitized;
};

/**
 * Mask sensitive data (e.g., email, phone)
 */
export const maskEmail = (email: string): string => {
  const [local, domain] = email.split('@');
  return `${local.slice(0, 2)}***@${domain}`;
};

export const maskPhone = (phone: string): string => {
  return phone.replace(/(\d{3})\d+(\d{3})/, '$1***$2');
};

/**
 * Sleep utility for async delays
 */
export const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Safely parse JSON
 */
export const safeJsonParse = <T>(str: string, fallback: T): T => {
  try {
    return JSON.parse(str) as T;
  } catch {
    return fallback;
  }
};

/**
 * Get start of day
 */
export const startOfDay = (date = new Date()): Date => {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
};

/**
 * Get end of day
 */
export const endOfDay = (date = new Date()): Date => {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d;
};
