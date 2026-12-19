/**
 * Admin Routes - Protected by ADMIN role
 */

import { Router } from 'express';
import { AdminController } from '../controllers/admin.controller';
import { authenticate } from '../middleware/authenticate';
import { adminOnly } from '../middleware/authorize';

const router = Router();
const ctrl = new AdminController();

router.use(authenticate, adminOnly);

/**
 * @swagger
 * /api/admin/dashboard:
 *   get:
 *     summary: Get admin dashboard statistics
 *     tags: [Admin]
 *     security:
 *       - BearerAuth: []
 */
router.get('/dashboard', ctrl.getDashboard.bind(ctrl));

/**
 * @swagger
 * /api/admin/users:
 *   get:
 *     summary: List all users
 *     tags: [Admin]
 *     security:
 *       - BearerAuth: []
 */
router.get('/users', ctrl.getUsers.bind(ctrl));

/**
 * @swagger
 * /api/admin/users/{userId}/status:
 *   patch:
 *     summary: Update user status (block/unblock/suspend)
 *     tags: [Admin]
 *     security:
 *       - BearerAuth: []
 */
router.patch('/users/:userId/status', ctrl.updateUserStatus.bind(ctrl));

/**
 * @swagger
 * /api/admin/fraud:
 *   get:
 *     summary: Get all fraud alerts
 *     tags: [Admin]
 *     security:
 *       - BearerAuth: []
 */
router.get('/fraud', ctrl.getFraudLogs.bind(ctrl));

/**
 * @swagger
 * /api/admin/fraud/{id}/resolve:
 *   patch:
 *     summary: Resolve a fraud alert
 *     tags: [Admin]
 *     security:
 *       - BearerAuth: []
 */
router.patch('/fraud/:id/resolve', ctrl.resolveFraudAlert.bind(ctrl));

export default router;
