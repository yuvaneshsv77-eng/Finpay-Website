/**
 * User Service - Profile management
 */

import { UserRepository } from '../repositories/user.repository';
import { AuditRepository } from '../repositories/audit.repository';
import { cache, CacheKeys } from '../config/redis';
import { IUpdateProfileDTO, IChangePasswordDTO } from '../interfaces';
import { NotFoundError, AuthenticationError, ConflictError } from '../utils/errors';
import { hashPassword, comparePassword, sanitizeUser } from '../utils/helpers';
import { logger } from '../config/logger';

const userRepo = new UserRepository();
const auditRepo = new AuditRepository();

export class UserService {
  async getProfile(userId: string) {
    const user = await userRepo.findById(userId);
    if (!user) throw new NotFoundError('User');
    return sanitizeUser(user as any);
  }

  async updateProfile(userId: string, dto: IUpdateProfileDTO) {
    if (dto.phone) {
      const existing = await userRepo.findByPhone(dto.phone);
      if (existing && existing.id !== userId) {
        throw new ConflictError('Phone number already in use');
      }
    }

    const updated = await userRepo.update(userId, dto);
    await cache.del(CacheKeys.user(userId));

    await auditRepo.create({
      action: 'PROFILE_UPDATED',
      entity: 'User',
      entityId: userId,
      performedBy: userId,
    });

    return sanitizeUser(updated as any);
  }

  async changePassword(userId: string, dto: IChangePasswordDTO) {
    const user = await userRepo.findById(userId);
    if (!user) throw new NotFoundError('User');

    const valid = await comparePassword(dto.currentPassword, user.password);
    if (!valid) throw new AuthenticationError('Current password is incorrect');

    const hashed = await hashPassword(dto.newPassword);
    await userRepo.update(userId, { password: hashed, refreshToken: null });
    await cache.del(CacheKeys.user(userId));

    await auditRepo.create({
      action: 'PASSWORD_CHANGED',
      entity: 'User',
      entityId: userId,
      performedBy: userId,
    });

    logger.info(`Password changed for user: ${userId}`);
  }

  async deleteAccount(userId: string) {
    const user = await userRepo.findById(userId);
    if (!user) throw new NotFoundError('User');

    await userRepo.softDelete(userId);
    await cache.del(CacheKeys.user(userId), CacheKeys.walletByUser(userId));

    await auditRepo.create({
      action: 'ACCOUNT_DELETED',
      entity: 'User',
      entityId: userId,
      performedBy: userId,
    });

    logger.info(`Account deleted: ${userId}`);
  }

  // Admin: List all users
  async getAllUsers(params: {
    page: number;
    limit: number;
    role?: any;
    status?: any;
    search?: string;
  }) {
    const skip = (params.page - 1) * params.limit;
    return userRepo.findAll({ skip, take: params.limit, ...params });
  }

  // Admin: Block/unblock user
  async updateUserStatus(userId: string, status: any, adminId: string) {
    const user = await userRepo.findById(userId);
    if (!user) throw new NotFoundError('User');

    await userRepo.update(userId, { status });

    await auditRepo.create({
      action: `USER_STATUS_CHANGED_TO_${status}`,
      entity: 'User',
      entityId: userId,
      performedBy: adminId,
    });

    return sanitizeUser({ ...user, status } as any);
  }
}
