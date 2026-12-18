/**
 * User Repository - Database operations for Users
 */

import { User, Role, UserStatus, Prisma } from '../types/prisma-shim';
import { BaseRepository } from './base.repository';
import { IRegisterDTO, IUpdateProfileDTO } from '../interfaces';

export class UserRepository extends BaseRepository {
  /**
   * Find user by ID (excluding deleted)
   */
  async findById(id: string): Promise<User | null> {
    return this.db.user.findFirst({
      where: { id, deletedAt: null },
    });
  }

  /**
   * Find user by email
   */
  async findByEmail(email: string): Promise<User | null> {
    return this.db.user.findFirst({
      where: { email: email.toLowerCase(), deletedAt: null },
    });
  }

  /**
   * Find user by phone
   */
  async findByPhone(phone: string): Promise<User | null> {
    return this.db.user.findFirst({
      where: { phone, deletedAt: null },
    });
  }

  /**
   * Find user by email verification token
   */
  async findByEmailVerifyToken(token: string): Promise<User | null> {
    return this.db.user.findFirst({
      where: { emailVerifyToken: token, deletedAt: null },
    });
  }

  /**
   * Find user by reset password token
   */
  async findByResetToken(token: string): Promise<User | null> {
    return this.db.user.findFirst({
      where: {
        resetPasswordToken: token,
        resetPasswordExpiry: { gt: new Date() },
        deletedAt: null,
      },
    });
  }

  /**
   * Create a new user
   */
  async create(data: IRegisterDTO & { 
    password: string;
    emailVerifyToken?: string;
    role?: Role;
  }): Promise<User> {
    return this.db.user.create({
      data: {
        name: data.name,
        email: data.email.toLowerCase(),
        password: data.password,
        phone: data.phone,
        role: data.role || Role.CUSTOMER,
        emailVerifyToken: data.emailVerifyToken,
      },
    });
  }

  /**
   * Update user fields
   */
  async update(id: string, data: Partial<IUpdateProfileDTO> & {
    password?: string;
    emailVerified?: boolean;
    emailVerifyToken?: string | null;
    resetPasswordToken?: string | null;
    resetPasswordExpiry?: Date | null;
    refreshToken?: string | null;
    otpCode?: string | null;
    otpExpiry?: Date | null;
    status?: UserStatus;
  }): Promise<User> {
    return this.db.user.update({
      where: { id },
      data,
    });
  }

  /**
   * Soft delete user
   */
  async softDelete(id: string): Promise<User> {
    return this.db.user.update({
      where: { id },
      data: { deletedAt: new Date(), status: UserStatus.INACTIVE },
    });
  }

  /**
   * List all users with filters (Admin)
   */
  async findAll(params: {
    skip?: number;
    take?: number;
    role?: Role;
    status?: UserStatus;
    search?: string;
  }): Promise<{ users: User[]; total: number }> {
    const where: Prisma.UserWhereInput = {
      deletedAt: null,
      ...(params.role && { role: params.role }),
      ...(params.status && { status: params.status }),
      ...(params.search && {
        OR: [
          { name: { contains: params.search } },
          { email: { contains: params.search } },
          { phone: { contains: params.search } },
        ],
      }),
    };

    const [users, total] = await Promise.all([
      this.db.user.findMany({
        where,
        skip: params.skip || 0,
        take: params.take || 10,
        orderBy: { createdAt: 'desc' },
      }),
      this.db.user.count({ where }),
    ]);

    return { users, total };
  }

  /**
   * Count users by status
   */
  async countByStatus(status: UserStatus): Promise<number> {
    return this.db.user.count({ where: { status, deletedAt: null } });
  }

  /**
   * Count total active users
   */
  async countTotal(): Promise<number> {
    return this.db.user.count({ where: { deletedAt: null } });
  }
}
