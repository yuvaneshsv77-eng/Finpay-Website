/**
 * Wallet & Transaction Validators
 */

import { body, param, query } from 'express-validator';
import { config } from '../config';

export const depositValidator = [
  body('amount')
    .notEmpty().withMessage('Amount is required')
    .isFloat({ min: config.transaction.minAmount }).withMessage(`Minimum deposit is ${config.transaction.minAmount}`)
    .isFloat({ max: config.transaction.maxAmount }).withMessage(`Maximum deposit is ${config.transaction.maxAmount}`),

  body('description')
    .optional()
    .trim()
    .isLength({ max: 255 }).withMessage('Description too long'),
];

export const withdrawValidator = [
  body('amount')
    .notEmpty().withMessage('Amount is required')
    .isFloat({ min: config.transaction.minAmount }).withMessage(`Minimum withdrawal is ${config.transaction.minAmount}`),

  body('description')
    .optional()
    .trim()
    .isLength({ max: 255 }).withMessage('Description too long'),
];

export const transferValidator = [
  body('receiverWalletId')
    .notEmpty().withMessage('Receiver wallet ID is required')
    .isUUID().withMessage('Invalid receiver wallet ID'),

  body('amount')
    .notEmpty().withMessage('Amount is required')
    .isFloat({ min: config.transaction.minAmount }).withMessage(`Minimum transfer is ${config.transaction.minAmount}`)
    .isFloat({ max: config.transaction.maxAmount }).withMessage(`Maximum transfer is ${config.transaction.maxAmount}`),

  body('description')
    .optional()
    .trim()
    .isLength({ max: 255 }).withMessage('Description too long'),
];

export const transactionQueryValidator = [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be 1-100'),
  query('type').optional().isIn(['DEPOSIT', 'WITHDRAWAL', 'TRANSFER', 'PAYMENT', 'REFUND']),
  query('status').optional().isIn(['PENDING', 'COMPLETED', 'FAILED', 'REVERSED', 'CANCELLED']),
  query('startDate').optional().isISO8601().withMessage('Invalid start date'),
  query('endDate').optional().isISO8601().withMessage('Invalid end date'),
  query('sortBy').optional().isIn(['createdAt', 'amount']).withMessage('Invalid sort field'),
  query('sortOrder').optional().isIn(['asc', 'desc']).withMessage('Sort order must be asc or desc'),
];

export const paymentValidator = [
  body('merchantId')
    .notEmpty().withMessage('Merchant ID is required')
    .isUUID().withMessage('Invalid merchant ID'),

  body('amount')
    .notEmpty().withMessage('Amount is required')
    .isFloat({ min: 0.01 }).withMessage('Amount must be greater than 0'),

  body('currency')
    .optional()
    .isLength({ min: 3, max: 3 }).withMessage('Currency must be 3 characters (e.g., USD)'),

  body('description')
    .optional()
    .trim()
    .isLength({ max: 255 }),

  body('webhookUrl')
    .optional()
    .isURL().withMessage('Invalid webhook URL'),
];

export const updateProfileValidator = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 }).withMessage('Name must be 2-100 characters'),

  body('phone')
    .optional()
    .trim()
    .matches(/^\+?[1-9]\d{9,14}$/).withMessage('Invalid phone number'),
];
