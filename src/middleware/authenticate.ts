/**
 * Authentication Middleware
 * Validates JWT access tokens on protected routes
 */

import { Request, Response, NextFunction } from 'express';
import { IAuthRequest } from '../interfaces';
import { verifyAccessToken, extractTokenFromHeader } from '../utils/jwt';
import { cache, CacheKeys } from '../config/redis';
import { sendError } from '../utils/response';
import { AuthenticationError } from '../utils/errors';

/**
 * Authenticate middleware - verifies JWT token
 */
export const authenticate = async (
  req: IAuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const token = extractTokenFromHeader(req.headers.authorization);

    // Check if token is blacklisted (logged out)
    const isBlacklisted = await cache.exists(CacheKeys.blacklist(token));
    if (isBlacklisted) {
      sendError(res, 'Token has been invalidated. Please login again', 401);
      return;
    }

    const payload = verifyAccessToken(token);

    req.user = {
      userId: payload.userId,
      email: payload.email,
      role: payload.role,
    };

    next();
  } catch (error) {
    if (error instanceof AuthenticationError) {
      sendError(res, error.message, 401);
    } else {
      sendError(res, 'Authentication failed', 401);
    }
  }
};
