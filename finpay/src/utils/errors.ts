/**
 * Custom Error Classes for FinPay
 */

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly isOperational: boolean;

  constructor(message: string, statusCode = 500, isOperational = true) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = isOperational;
    Object.setPrototypeOf(this, new.target.prototype);
    Error.captureStackTrace(this);
  }
}

export class ValidationError extends AppError {
  constructor(message: string) {
    super(message, 400);
    this.name = 'ValidationError';
  }
}

export class AuthenticationError extends AppError {
  constructor(message = 'Authentication required') {
    super(message, 401);
    this.name = 'AuthenticationError';
  }
}

export class AuthorizationError extends AppError {
  constructor(message = 'Insufficient permissions') {
    super(message, 403);
    this.name = 'AuthorizationError';
  }
}

export class NotFoundError extends AppError {
  constructor(resource = 'Resource') {
    super(`${resource} not found`, 404);
    this.name = 'NotFoundError';
  }
}

export class ConflictError extends AppError {
  constructor(message: string) {
    super(message, 409);
    this.name = 'ConflictError';
  }
}

export class InsufficientFundsError extends AppError {
  constructor() {
    super('Insufficient wallet balance to complete this transaction', 422);
    this.name = 'InsufficientFundsError';
  }
}

export class WalletFrozenError extends AppError {
  constructor() {
    super('Wallet is frozen and cannot process transactions', 422);
    this.name = 'WalletFrozenError';
  }
}

export class FraudDetectedError extends AppError {
  constructor() {
    super('Transaction flagged as potentially fraudulent and blocked', 422);
    this.name = 'FraudDetectedError';
  }
}

export class RateLimitError extends AppError {
  constructor() {
    super('Too many requests, please try again later', 429);
    this.name = 'RateLimitError';
  }
}

export class ExternalServiceError extends AppError {
  constructor(service: string) {
    super(`External service error: ${service}`, 502);
    this.name = 'ExternalServiceError';
  }
}
