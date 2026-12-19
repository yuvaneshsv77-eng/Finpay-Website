/**
 * Notification Repository
 */

import { Notification, NotificationStatus, Prisma } from '../types/prisma-shim';
import { BaseRepository } from './base.repository';
import { ICreateNotificationDTO } from '../interfaces';

export class NotificationRepository extends BaseRepository {
  async create(data: ICreateNotificationDTO): Promise<Notification> {
    return this.db.notification.create({
      data: {
        userId: data.userId,
        title: data.title,
        message: data.message,
        type: data.type || 'INFO',
        metadata: data.metadata as Prisma.InputJsonValue,
      },
    });
  }

  async findByUser(
    userId: string,
    skip = 0,
    take = 20
  ): Promise<{ notifications: Notification[]; total: number }> {
    const where = { userId };
    const [notifications, total] = await Promise.all([
      this.db.notification.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
      }),
      this.db.notification.count({ where }),
    ]);
    return { notifications, total };
  }

  async markAsRead(id: string, userId: string): Promise<Notification> {
    return this.db.notification.update({
      where: { id },
      data: { status: NotificationStatus.READ },
    });
  }

  async markAllRead(userId: string): Promise<void> {
    await this.db.notification.updateMany({
      where: { userId, status: NotificationStatus.UNREAD },
      data: { status: NotificationStatus.READ },
    });
  }

  async countUnread(userId: string): Promise<number> {
    return this.db.notification.count({
      where: { userId, status: NotificationStatus.UNREAD },
    });
  }
}
