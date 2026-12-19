/**
 * Auth Service - Handles all authentication logic
 */

import { User } from '../types/prisma-shim';
import { loginGuard, trackDevice } from './security.service';
import { UserRepository } from '../repositories/user.repository';
import { WalletRepository } from '../repositories/wallet.repository';
import { AuditRepository } from '../repositories/audit.repository';
import { emailService } from './email.service';
import {
  IRegisterDTO,
  ILoginDTO,
  IAuthResponse,
  IUserPublic,
  IForgotPasswordDTO,
  IResetPasswordDTO,
} from '../interfaces';
import {
  hashPassword,
  comparePassword,
  generateSecureToken,
  generateVirtualAccountNumber,
  addMinutes,
  addDays,
  sanitizeUser,
  isTokenExpired,
} from '../utils/helpers';
import { generateTokenPair, verifyRefreshToken } from '../utils/jwt';
import {
  AuthenticationError,
  ConflictError,
  NotFoundError,
  ValidationError,
} from '../utils/errors';
import { cache, CacheKeys, CacheTTL } from '../config/redis';
import { logger, securityLogger } from '../config/logger';

const userRepo = new UserRepository();
const walletRepo = new WalletRepository();
const auditRepo = new AuditRepository();

export class AuthService {
  /**
   * Register a new user and create their wallet
   */
  async register(dto: IRegisterDTO): Promise<IAuthResponse> {
    // Check for existing email
    const existingEmail = await userRepo.findByEmail(dto.email);
    if (existingEmail) {
      throw new ConflictError('An account with this email already exists');
    }

    // Check for existing phone
    if (dto.phone) {
      const existingPhone = await userRepo.findByPhone(dto.phone);
      if (existingPhone) {
        throw new ConflictError('An account with this phone number already exists');
      }
    }

    const hashedPassword = await hashPassword(dto.password);
    const emailVerifyToken = generateSecureToken();

    // Create user
    const user = await userRepo.create({
      ...dto,
      password: hashedPassword,
      emailVerifyToken,
    });

    // Create wallet for user
    await walletRepo.create({
      userId: user.id,
      currency: 'USD',
      virtualAccountNo: generateVirtualAccountNumber(),
    });

    // Send verification email
    await emailService.sendVerificationEmail(user.email, user.name, emailVerifyToken);

    // Generate token pair
    const tokens = generateTokenPair(user.id, user.email, user.role);

    // Store refresh token hash
    await userRepo.update(user.id, { refreshToken: tokens.refreshToken });

    // Audit log
    await auditRepo.create({
      action: 'USER_REGISTERED',
      entity: 'User',
      entityId: user.id,
      performedBy: user.id,
    });

    logger.info(`New user registered: ${user.email}`);

    return {
      user: sanitizeUser(user as any) as unknown as IUserPublic,
      tokens,
    };
  }

  /**
   * Login user
   */
  async login(
    dto: ILoginDTO,
    ipAddress?: string,
    userAgent?: string
  ): Promise<IAuthResponse> {
    if (await loginGuard.isLocked(dto.email)) {
      throw new AuthenticationError('Too many failed attempts. Try again in 15 minutes');
    }
    const user = await userRepo.findByEmail(dto.email);

    if (!user) {
      await loginGuard.fail(dto.email);
      securityLogger.log({ event: 'FAILED_LOGIN', email: dto.email, ip: ipAddress });
      throw new AuthenticationError('Invalid email or password');
    }

    const isValidPassword = await comparePassword(dto.password, user.password);
    if (!isValidPassword) {
      await loginGuard.fail(dto.email);
      securityLogger.log({ event: 'FAILED_LOGIN', userId: user.id, ip: ipAddress });
      throw new AuthenticationError('Invalid email or password');
    }

    if (user.status === 'BLOCKED' || user.status === 'SUSPENDED') {
      securityLogger.log({ event: 'BLOCKED_LOGIN_ATTEMPT', userId: user.id, ip: ipAddress });
      throw new AuthenticationError('Your account has been suspended. Please contact support');
    }

    await loginGuard.clear(dto.email);
    const newDevice = await trackDevice(user.id, userAgent);
    if (newDevice) securityLogger.log({ event: 'NEW_DEVICE_LOGIN', userId: user.id, ip: ipAddress });

    const tokens = generateTokenPair(user.id, user.email, user.role);

    // Store refresh token
    await userRepo.update(user.id, { refreshToken: tokens.refreshToken });

    // Cache user for quick lookups
    await cache.set(CacheKeys.user(user.id), sanitizeUser(user as any), CacheTTL.MEDIUM);

    // Audit log
    await auditRepo.create({
      action: 'USER_LOGIN',
      entity: 'User',
      entityId: user.id,
      performedBy: user.id,
      ipAddress,
      userAgent,
    });

    logger.info(`User logged in: ${user.email}`);

    return {
      user: sanitizeUser(user as any) as unknown as IUserPublic,
      tokens,
    };
  }

  /**
   * Logout user - invalidate tokens
   */
  async logout(userId: string, accessToken: string): Promise<void> {
    // Blacklist the access token
    await cache.set(CacheKeys.blacklist(accessToken), true, CacheTTL.LONG);

    // Clear refresh token from DB
    await userRepo.update(userId, { refreshToken: null });

    // Clear cache
    await cache.del(CacheKeys.user(userId));

    await auditRepo.create({
      action: 'USER_LOGOUT',
      entity: 'User',
      entityId: userId,
      performedBy: userId,
    });

    logger.info(`User logged out: ${userId}`);
  }

  /**
   * Refresh access token using refresh token
   */
  async refreshTokens(refreshToken: string): Promise<{ accessToken: string; expiresIn: string }> {
    const payload = verifyRefreshToken(refreshToken);

    const user = await userRepo.findById(payload.userId);
    if (!user || user.refreshToken !== refreshToken) {
      throw new AuthenticationError('Invalid or expired refresh token');
    }

    if (user.status === 'BLOCKED' || user.status === 'SUSPENDED') {
      throw new AuthenticationError('Account suspended');
    }

    const tokens = generateTokenPair(user.id, user.email, user.role);
    await userRepo.update(user.id, { refreshToken: tokens.refreshToken });

    return { accessToken: tokens.accessToken, expiresIn: tokens.expiresIn };
  }

  /**
   * Verify email with token
   */
  async verifyEmail(token: string): Promise<void> {
    const user = await userRepo.findByEmailVerifyToken(token);
    if (!user) {
      throw new ValidationError('Invalid or expired verification token');
    }

    await userRepo.update(user.id, {
      emailVerified: true,
      emailVerifyToken: null,
    });

    logger.info(`Email verified for user: ${user.email}`);
  }

  /**
   * Send forgot password email
   */
  async forgotPassword(dto: IForgotPasswordDTO): Promise<void> {
    const user = await userRepo.findByEmail(dto.email);
    if (!user) {
      // Don't reveal whether email exists
      return;
    }

    const token = generateSecureToken();
    const expiry = addMinutes(new Date(), 60); // 1 hour

    await userRepo.update(user.id, {
      resetPasswordToken: token,
      resetPasswordExpiry: expiry,
    });

    await emailService.sendPasswordResetEmail(user.email, user.name, token);

    await auditRepo.create({
      action: 'PASSWORD_RESET_REQUESTED',
      entity: 'User',
      entityId: user.id,
      performedBy: user.id,
    });
  }

  /**
   * Reset password with token
   */
  async resetPassword(dto: IResetPasswordDTO): Promise<void> {
    const user = await userRepo.findByResetToken(dto.token);
    if (!user) {
      throw new ValidationError('Invalid or expired reset token');
    }

    const hashedPassword = await hashPassword(dto.password);

    await userRepo.update(user.id, {
      password: hashedPassword,
      resetPasswordToken: null,
      resetPasswordExpiry: null,
      refreshToken: null, // Invalidate all sessions
    });

    // Clear all cached data for user
    await cache.del(CacheKeys.user(user.id));

    await auditRepo.create({
      action: 'PASSWORD_RESET_COMPLETED',
      entity: 'User',
      entityId: user.id,
      performedBy: user.id,
    });

    logger.info(`Password reset for user: ${user.email}`);
  }
}
