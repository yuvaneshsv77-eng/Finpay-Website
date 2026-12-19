/**
 * Payment Routes
 */

import { Router } from 'express';
import { PaymentController } from '../controllers/payment.controller';
import { authenticate } from '../middleware/authenticate';
import { validate } from '../middleware/validate';
import { paymentValidator } from '../validators/wallet.validator';
import { body } from 'express-validator';

const router = Router();
const ctrl = new PaymentController();

router.use(authenticate);

/**
 * @swagger
 * /api/payments:
 *   post:
 *     summary: Create a merchant payment
 *     tags: [Payments]
 *     security:
 *       - BearerAuth: []
 */
router.post('/', paymentValidator, validate, ctrl.createPayment.bind(ctrl));

/**
 * @swagger
 * /api/payments/refund:
 *   post:
 *     summary: Refund a completed payment
 *     tags: [Payments]
 *     security:
 *       - BearerAuth: []
 */
router.post(
  '/refund',
  [body('paymentId').notEmpty().isUUID().withMessage('Valid payment ID required')],
  validate,
  ctrl.refund.bind(ctrl)
);

/**
 * @swagger
 * /api/payments/{id}:
 *   get:
 *     summary: Get payment by ID
 *     tags: [Payments]
 *     security:
 *       - BearerAuth: []
 */
router.get('/:id', ctrl.getPayment.bind(ctrl));

export default router;
