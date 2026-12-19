/**
 * Wallet Routes
 */

import { Router } from 'express';
import { WalletController } from '../controllers/wallet.controller';
import { authenticate } from '../middleware/authenticate';
import { validate } from '../middleware/validate';
import { transactionLimiter } from '../middleware/rateLimiter';
import {
  depositValidator,
  withdrawValidator,
  transferValidator,
  transactionQueryValidator,
} from '../validators/wallet.validator';

const router = Router();
const ctrl = new WalletController();

router.use(authenticate);

/**
 * @swagger
 * /api/wallet:
 *   get:
 *     summary: Get current user's wallet
 *     tags: [Wallet]
 *     security:
 *       - BearerAuth: []
 */
router.get('/', ctrl.getWallet.bind(ctrl));

/**
 * @swagger
 * /api/wallet/deposit:
 *   post:
 *     summary: Deposit funds into wallet
 *     tags: [Wallet]
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [amount]
 *             properties:
 *               amount:
 *                 type: number
 *                 example: 500
 *               description:
 *                 type: string
 *                 example: "Bank transfer deposit"
 */
router.post('/deposit', transactionLimiter, depositValidator, validate, ctrl.deposit.bind(ctrl));

/**
 * @swagger
 * /api/wallet/withdraw:
 *   post:
 *     summary: Withdraw funds from wallet
 *     tags: [Wallet]
 *     security:
 *       - BearerAuth: []
 */
router.post('/withdraw', transactionLimiter, withdrawValidator, validate, ctrl.withdraw.bind(ctrl));

/**
 * @swagger
 * /api/wallet/transfer:
 *   post:
 *     summary: Transfer funds to another wallet
 *     tags: [Wallet]
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [receiverWalletId, amount]
 *             properties:
 *               receiverWalletId:
 *                 type: string
 *                 format: uuid
 *               amount:
 *                 type: number
 *                 example: 100
 *               description:
 *                 type: string
 */
router.post('/transfer', transactionLimiter, transferValidator, validate, ctrl.transfer.bind(ctrl));

export default router;
