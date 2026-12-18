/**
 * Global Error Handler Middleware
 * Handles all errors thrown in the application
 */

import { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils/errors';
import { logger } from '../config/logger';
import { config } from '../config';

export const errorHandler = (
  error: Error,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  // Log every error
  logger.error('Request error', {
    message: error.message,
    stack: config.app.isDev ? error.stack : undefined,
    path: req.path,
    method: req.method,
    body: req.body,
    ip: req.ip,
  });

  // Handle Prisma errors
  if (error.constructor.name === 'PrismaClientKnownRequestError') {
    const prismaError = error as any;
    if (prismaError.code === 'P2002') {
      res.status(409).json({
        success: false,
        message: 'A record with this value already exists',
        error: 'DUPLICATE_ENTRY',
      });
      return;
    }
    if (prismaError.code === 'P2025') {
      res.status(404).json({
        success: false,
        message: 'Record not found',
        error: 'NOT_FOUND',
      });
      return;
    }
  }

  // Handle validation errors from express-validator
  if (error.name === 'ValidationError') {
    res.status(400).json({
      success: false,
      message: error.message,
      error: 'VALIDATION_ERROR',
    });
    return;
  }

  // Handle JWT errors
  if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
    res.status(401).json({
      success: false,
      message: 'Invalid or expired token',
      error: 'TOKEN_ERROR',
    });
    return;
  }

  // Handle known operational errors (AppError subclasses)
  if (error instanceof AppError && error.isOperational) {
    res.status(error.statusCode).json({
      success: false,
      message: error.message,
      error: error.name,
    });
    return;
  }

  // Unknown/unexpected errors
  const statusCode = res.statusCode !== 200 ? res.statusCode : 500;
  res.status(statusCode).json({
    success: false,
    message: config.app.isProd
      ? 'An unexpected error occurred. Please try again later'
      : error.message,
    ...(config.app.isDev && { stack: error.stack }),
    error: 'INTERNAL_ERROR',
  });
};

/**
 * 404 Not Found handler
 */
export const notFoundHandler = (req: Request, res: Response): void => {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.path} not found`,
    error: 'NOT_FOUND',
  });
};
