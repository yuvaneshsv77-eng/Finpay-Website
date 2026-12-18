/**
 * User Routes
 */

import { Router } from 'express';
import { UserController } from '../controllers/user.controller';
import { authenticate } from '../middleware/authenticate';
import { validate } from '../middleware/validate';
import { updateProfileValidator } from '../validators/wallet.validator';

const router = Router();
const ctrl = new UserController();

router.use(authenticate);

/**
 * @swagger
 * /api/users/profile:
 *   get:
 *     summary: Get current user profile
 *     tags: [Users]
 *     security:
 *       - BearerAuth: []
 */
router.get('/profile', ctrl.getProfile.bind(ctrl));

/**
 * @swagger
 * /api/users/profile:
 *   put:
 *     summary: Update current user profile
 *     tags: [Users]
 *     security:
 *       - BearerAuth: []
 */
router.put('/profile', updateProfileValidator, validate, ctrl.updateProfile.bind(ctrl));

/**
 * @swagger
 * /api/users/profile:
 *   delete:
 *     summary: Soft-delete account
 *     tags: [Users]
 *     security:
 *       - BearerAuth: []
 */
router.delete('/profile', ctrl.deleteAccount.bind(ctrl));

router.put('/change-password', ctrl.changePassword.bind(ctrl));

export default router;
