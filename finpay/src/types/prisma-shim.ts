/**
 * Prisma Type Definitions Shim
 * Plain JS-compatible version for Babel/Jest environments.
 * Replace with generated @prisma/client after running: npx prisma generate
 */

// Use const objects instead of TS enums for Babel compatibility
export const Role = { ADMIN: 'ADMIN', CUSTOMER: 'CUSTOMER', MERCHANT: 'MERCHANT' } as const;
export type Role = typeof Role[keyof typeof Role];

export const UserStatus = { ACTIVE: 'ACTIVE', INACTIVE: 'INACTIVE', SUSPENDED: 'SUSPENDED', BLOCKED: 'BLOCKED' } as const;
export type UserStatus = typeof UserStatus[keyof typeof UserStatus];

export const WalletStatus = { ACTIVE: 'ACTIVE', FROZEN: 'FROZEN', CLOSED: 'CLOSED' } as const;
export type WalletStatus = typeof WalletStatus[keyof typeof WalletStatus];

export const TransactionType = { DEPOSIT: 'DEPOSIT', WITHDRAWAL: 'WITHDRAWAL', TRANSFER: 'TRANSFER', PAYMENT: 'PAYMENT', REFUND: 'REFUND' } as const;
export type TransactionType = typeof TransactionType[keyof typeof TransactionType];

export const TransactionStatus = { PENDING: 'PENDING', COMPLETED: 'COMPLETED', FAILED: 'FAILED', REVERSED: 'REVERSED', CANCELLED: 'CANCELLED' } as const;
export type TransactionStatus = typeof TransactionStatus[keyof typeof TransactionStatus];

export const PaymentStatus = { PENDING: 'PENDING', COMPLETED: 'COMPLETED', FAILED: 'FAILED', REFUNDED: 'REFUNDED' } as const;
export type PaymentStatus = typeof PaymentStatus[keyof typeof PaymentStatus];

export const NotificationStatus = { UNREAD: 'UNREAD', READ: 'READ' } as const;
export type NotificationStatus = typeof NotificationStatus[keyof typeof NotificationStatus];

export interface User {
  id: string; name: string; email: string; password: string;
  phone: string | null; role: Role; status: UserStatus;
  emailVerified: boolean; emailVerifyToken: string | null;
  resetPasswordToken: string | null; resetPasswordExpiry: Date | null;
  refreshToken: string | null; otpCode: string | null; otpExpiry: Date | null;
  deletedAt: Date | null; createdAt: Date; updatedAt: Date;
}

export interface Wallet {
  id: string; userId: string;
  balance: { toNumber(): number };
  currency: string; status: WalletStatus;
  virtualAccountNo: string | null; createdAt: Date; updatedAt: Date;
}

export interface Transaction {
  id: string; referenceId: string; senderWalletId: string; receiverWalletId: string;
  amount: { toNumber(): number }; fee: { toNumber(): number };
  type: TransactionType; status: TransactionStatus;
  description: string | null; metadata: unknown; createdAt: Date; updatedAt: Date;
}

export interface Payment {
  id: string; referenceId: string; merchantId: string; customerId: string;
  amount: { toNumber(): number }; currency: string; status: PaymentStatus;
  description: string | null; webhookUrl: string | null;
  metadata: unknown; createdAt: Date; updatedAt: Date;
}

export interface AuditLog {
  id: string; action: string; entity: string; entityId: string | null;
  performedBy: string; ipAddress: string | null; userAgent: string | null;
  details: unknown; timestamp: Date;
}

export interface Notification {
  id: string; userId: string; title: string; message: string;
  type: string; status: NotificationStatus; metadata: unknown; createdAt: Date;
}

export interface FraudLog {
  id: string; transactionId: string; reason: string; riskScore: number;
  details: unknown; reviewedBy: string | null; resolved: boolean; createdAt: Date;
}

export namespace Prisma {
  export type TransactionClient = any;
  export type InputJsonValue = unknown;
  export interface UserWhereInput { [key: string]: any }
  export interface TransactionWhereInput { [key: string]: any }
  export interface TransactionOrderByWithRelationInput { [key: string]: any }
  export interface FraudLogWhereInput { [key: string]: any }
  export type Decimal = { toNumber(): number };
}

export class PrismaClient {
  user: any = {};
  wallet: any = {};
  transaction: any = {};
  payment: any = {};
  auditLog: any = {};
  notification: any = {};
  fraudLog: any = {};
  $connect(): Promise<void> { return Promise.resolve(); }
  $disconnect(): Promise<void> { return Promise.resolve(); }
  $transaction(fn: (tx: any) => Promise<any>): Promise<any> { return fn(this); }
  $on(_event: string, _callback: any): void {}
}
