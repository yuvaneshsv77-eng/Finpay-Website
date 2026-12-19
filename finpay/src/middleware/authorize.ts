/**
 * Authorization Middleware - Role-Based Access Control
 */

import { Response, NextFunction } from 'express';
import { Role } from '../types/prisma-shim';
import { IAuthRequest } from '../interfaces';
import { sendError } from '../utils/response';

/**
 * Authorize middleware - checks if user has required role(s)
 * @param roles - allowed roles
 */
export const authorize = (...roles: Role[]) => {
  return (req: IAuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      sendError(res, 'Authentication required', 401);
      return;
    }

    if (!roles.includes(req.user.role)) {
      sendError(
        res,
        `Access denied. Required role: ${roles.join(' or ')}. Your role: ${req.user.role}`,
        403
      );
      return;
    }

    next();
  };
};

// Convenience middleware exports
export const adminOnly = authorize(Role.ADMIN);
export const merchantOrAdmin = authorize(Role.MERCHANT, Role.ADMIN);
export const authenticatedUser = authorize(Role.CUSTOMER, Role.MERCHANT, Role.ADMIN);
