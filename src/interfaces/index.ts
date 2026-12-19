/**
 * Core TypeScript Interfaces for FinPay Backend
 */

import { Role, UserStatus, WalletStatus, TransactionType, TransactionStatus, PaymentStatus } from '../types/prisma-shim';
import { Request } from 'express';

// ===== USER INTERFACES =====

export interface IUser {
  id: string;
  name: string;
  email: string;
  password: string;
  phone?: string | null;
  role: Role;
  status: UserStatus;
  emailVerified: boolean;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date | null;
}

export interface IUserPublic {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  role: Role;
  status: UserStatus;
  emailVerified: boolean;
  createdAt: Date;
}

export interface IRegisterDTO {
  name: string;
  email: string;
  password: string;
  phone?: string;
  role?: Role;
}

export interface ILoginDTO {
  email: string;
  password: string;
}

export interface IUpdateProfileDTO {
  name?: string;
  phone?: string;
}

export interface IChangePasswordDTO {
  currentPassword: string;
  newPassword: string;
}

export interface IForgotPasswordDTO {
  email: string;
}

export interface IResetPasswordDTO {
  token: string;
  password: string;
}

// ===== WALLET INTERFACES =====

export interface IWallet {
  id: string;
  userId: string;
  balance: number;
  currency: string;
  status: WalletStatus;
  virtualAccountNo?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface IDepositDTO {
  amount: number;
  description?: string;
}

export interface IWithdrawDTO {
  amount: number;
  description?: string;
}

export interface ITransferDTO {
  receiverWalletId: string;
  amount: number;
  description?: string;
}

// ===== TRANSACTION INTERFACES =====

export interface ITransaction {
  id: string;
  referenceId: string;
  senderWalletId: string;
  receiverWalletId: string;
  amount: number;
  fee: number;
  type: TransactionType;
  status: TransactionStatus;
  description?: string | null;
  metadata?: Record<string, unknown> | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ITransactionFilter {
  type?: TransactionType;
  status?: TransactionStatus;
  startDate?: Date;
  endDate?: Date;
  minAmount?: number;
  maxAmount?: number;
  search?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

// ===== PAYMENT INTERFACES =====

export interface IPayment {
  id: string;
  referenceId: string;
  merchantId: string;
  customerId: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  description?: string | null;
  webhookUrl?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ICreatePaymentDTO {
  merchantId: string;
  amount: number;
  currency?: string;
  description?: string;
  webhookUrl?: string;
}

export interface IRefundDTO {
  paymentId: string;
  reason?: string;
}

// ===== AUTH INTERFACES =====

export interface ITokenPayload {
  userId: string;
  email: string;
  role: Role;
  type: 'access' | 'refresh';
}

export interface ITokenPair {
  accessToken: string;
  refreshToken: string;
  expiresIn: string;
}

export interface IAuthResponse {
  user: IUserPublic;
  tokens: ITokenPair;
}

// ===== FRAUD INTERFACES =====

export interface IFraudLog {
  id: string;
  transactionId: string;
  reason: string;
  riskScore: number;
  details?: Record<string, unknown> | null;
  resolved: boolean;
  createdAt: Date;
}

export interface IFraudCheckResult {
  isFraudulent: boolean;
  riskScore: number;
  reasons: string[];
}

// ===== AUDIT INTERFACES =====

export interface IAuditLog {
  id: string;
  action: string;
  entity: string;
  entityId?: string | null;
  performedBy: string;
  ipAddress?: string | null;
  userAgent?: string | null;
  details?: Record<string, unknown> | null;
  timestamp: Date;
}

export interface ICreateAuditLogDTO {
  action: string;
  entity: string;
  entityId?: string;
  performedBy: string;
  ipAddress?: string;
  userAgent?: string;
  details?: Record<string, unknown>;
}

// ===== NOTIFICATION INTERFACES =====

export interface INotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: string;
  status: string;
  createdAt: Date;
}

export interface ICreateNotificationDTO {
  userId: string;
  title: string;
  message: string;
  type?: string;
  metadata?: Record<string, unknown>;
}

// ===== PAGINATION INTERFACES =====

export interface IPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface IPaginatedResponse<T> {
  data: T[];
  pagination: IPagination;
}

// ===== API RESPONSE INTERFACES =====

export interface IApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data?: T;
  error?: string;
  meta?: Record<string, unknown>;
}

// ===== ADMIN INTERFACES =====

export interface IDashboardStats {
  totalUsers: number;
  totalRevenue: number;
  todayTransactions: number;
  failedTransactions: number;
  blockedAccounts: number;
  totalWallets: number;
  pendingTransactions: number;
  fraudAlerts: number;
}

// ===== REQUEST EXTENSION =====

export interface IAuthRequest extends Request {
  user?: {
    userId: string;
    email: string;
    role: Role;
  };
}

// ===== EMAIL INTERFACES =====

export interface IEmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}
