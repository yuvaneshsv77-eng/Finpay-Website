/**
 * Notification Controller
 */

import { Response, NextFunction } from 'express';
import { IAuthRequest } from '../interfaces';
import { NotificationRepository } from '../repositories/notification.repository';
import { sendSuccess, buildPagination, sendPaginated } from '../utils/response';

const notifRepo = new NotificationRepository();
const str = (v: unknown): string => (Array.isArray(v) ? String(v[0]) : String(v || ''));

export class NotificationController {
  async getNotifications(req: IAuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const page = parseInt(str(req.query.page) || '1', 10);
      const limit = parseInt(str(req.query.limit) || '20', 10);
      const skip = (page - 1) * limit;

      const { notifications, total } = await notifRepo.findByUser(req.user!.userId, skip, limit);
      const unreadCount = await notifRepo.countUnread(req.user!.userId);

      res.json({
        success: true,
        message: 'Notifications retrieved',
        data: { notifications, pagination: buildPagination(page, limit, total), unreadCount },
      });
    } catch (error) { next(error); }
  }

  async markAsRead(req: IAuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      await notifRepo.markAsRead(req.params["id"] as string, req.user!.userId as string);
      sendSuccess(res, null, 'Notification marked as read');
    } catch (error) { next(error); }
  }

  async markAllRead(req: IAuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      await notifRepo.markAllRead(req.user!.userId);
      sendSuccess(res, null, 'All notifications marked as read');
    } catch (error) { next(error); }
  }
}
