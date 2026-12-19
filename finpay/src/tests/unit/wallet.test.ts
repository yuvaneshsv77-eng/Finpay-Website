/**
 * Wallet Service Unit Tests
 */

import { WalletService } from '../../services/wallet.service';
import { WalletRepository } from '../../repositories/wallet.repository';
import { TransactionRepository } from '../../repositories/transaction.repository';
import { NotificationRepository } from '../../repositories/notification.repository';
import { AuditRepository } from '../../repositories/audit.repository';
import { FraudService } from '../../services/fraud.service';
import {
  InsufficientFundsError,
  WalletFrozenError,
  ValidationError,
  NotFoundError,
} from '../../utils/errors';
import { WalletStatus } from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/library';

// Mock Prisma client
jest.mock('../../config/database', () => ({
  prisma: {
    $transaction: jest.fn((fn) => fn({
      wallet: {
        update: jest.fn().mockResolvedValue({}),
        findUnique: jest.fn().mockResolvedValue({ id: 'wallet-1', balance: new Decimal(1000) }),
      },
      transaction: {
        create: jest.fn().mockResolvedValue({
          id: 'txn-1',
          referenceId: 'TXN-REF-001',
          amount: 100,
          fee: 0,
          type: 'DEPOSIT',
          status: 'COMPLETED',
          createdAt: new Date(),
        }),
      },
    })),
  },
}));

jest.mock('../../repositories/wallet.repository');
jest.mock('../../repositories/transaction.repository');
jest.mock('../../repositories/notification.repository');
jest.mock('../../repositories/audit.repository');
jest.mock('../../repositories/user.repository');
jest.mock('../../services/fraud.service');
jest.mock('../../services/email.service');
jest.mock('../../config/redis', () => ({
  cache: {
    get: jest.fn().mockResolvedValue(null),
    set: jest.fn().mockResolvedValue(undefined),
    del: jest.fn().mockResolvedValue(undefined),
  },
  CacheKeys: {
    walletByUser: (id: string) => `wallet:user:${id}`,
    wallet: (id: string) => `wallet:${id}`,
  },
  CacheTTL: { SHORT: 60 },
}));

const mockWallet = {
  id: 'wallet-uuid-1',
  userId: 'user-uuid-1',
  balance: new Decimal(1000),
  currency: 'USD',
  status: WalletStatus.ACTIVE,
  virtualAccountNo: 'FP12345678',
  createdAt: new Date(),
  updatedAt: new Date(),
};

const mockFrozenWallet = {
  ...mockWallet,
  status: WalletStatus.FROZEN,
};

const MockWalletRepo = WalletRepository as jest.MockedClass<typeof WalletRepository>;
const MockNotifRepo = NotificationRepository as jest.MockedClass<typeof NotificationRepository>;
const MockAuditRepo = AuditRepository as jest.MockedClass<typeof AuditRepository>;
const MockFraudService = FraudService as jest.MockedClass<typeof FraudService>;

describe('WalletService', () => {
  let walletService: WalletService;
  let walletRepoInstance: jest.Mocked<WalletRepository>;
  let notifRepoInstance: jest.Mocked<NotificationRepository>;
  let fraudServiceInstance: jest.Mocked<FraudService>;

  beforeEach(() => {
    jest.clearAllMocks();

    walletRepoInstance = {
      findById: jest.fn(),
      findByUserId: jest.fn(),
      findByIdWithUser: jest.fn(),
      create: jest.fn(),
      updateBalance: jest.fn(),
      updateStatus: jest.fn(),
      getBalanceForUpdate: jest.fn(),
      countTotal: jest.fn(),
      sumAllBalances: jest.fn(),
    } as any;

    notifRepoInstance = {
      create: jest.fn().mockResolvedValue({}),
    } as any;

    fraudServiceInstance = {
      checkTransaction: jest.fn().mockResolvedValue({
        isFraudulent: false,
        riskScore: 0,
        reasons: [],
      }),
      logFraud: jest.fn(),
    } as any;

    MockWalletRepo.mockImplementation(() => walletRepoInstance);
    MockNotifRepo.mockImplementation(() => notifRepoInstance);
    MockFraudService.mockImplementation(() => fraudServiceInstance);
    MockAuditRepo.mockImplementation(() => ({ create: jest.fn() } as any));

    walletService = new WalletService();
  });

  // ===== GET WALLET =====
  describe('getWallet()', () => {
    it('should return wallet for valid user', async () => {
      walletRepoInstance.findByUserId.mockResolvedValue(mockWallet);

      const result = await walletService.getWallet('user-uuid-1');

      expect(result).toEqual(mockWallet);
      expect(walletRepoInstance.findByUserId).toHaveBeenCalledWith('user-uuid-1');
    });

    it('should throw NotFoundError if wallet does not exist', async () => {
      walletRepoInstance.findByUserId.mockResolvedValue(null);

      await expect(walletService.getWallet('user-uuid-1')).rejects.toThrow(NotFoundError);
    });
  });

  // ===== DEPOSIT TESTS =====
  describe('deposit()', () => {
    it('should deposit funds successfully', async () => {
      walletRepoInstance.findByUserId.mockResolvedValue(mockWallet);

      const result = await walletService.deposit('user-uuid-1', {
        amount: 500,
        description: 'Test deposit',
      });

      expect(result).toHaveProperty('id');
      expect(result.type).toBe('DEPOSIT');
      expect(result.status).toBe('COMPLETED');
    });

    it('should throw ValidationError for zero amount', async () => {
      walletRepoInstance.findByUserId.mockResolvedValue(mockWallet);

      await expect(
        walletService.deposit('user-uuid-1', { amount: 0 })
      ).rejects.toThrow(ValidationError);
    });

    it('should throw ValidationError for negative amount', async () => {
      walletRepoInstance.findByUserId.mockResolvedValue(mockWallet);

      await expect(
        walletService.deposit('user-uuid-1', { amount: -100 })
      ).rejects.toThrow(ValidationError);
    });

    it('should throw WalletFrozenError for frozen wallet', async () => {
      walletRepoInstance.findByUserId.mockResolvedValue(mockFrozenWallet);

      await expect(
        walletService.deposit('user-uuid-1', { amount: 100 })
      ).rejects.toThrow(WalletFrozenError);
    });

    it('should throw NotFoundError if wallet does not exist', async () => {
      walletRepoInstance.findByUserId.mockResolvedValue(null);

      await expect(
        walletService.deposit('user-uuid-1', { amount: 100 })
      ).rejects.toThrow(NotFoundError);
    });
  });

  // ===== WITHDRAW TESTS =====
  describe('withdraw()', () => {
    it('should throw InsufficientFundsError when balance is too low', async () => {
      walletRepoInstance.findByUserId.mockResolvedValue({
        ...mockWallet,
        balance: new Decimal(10), // Only $10 balance
      });

      await expect(
        walletService.withdraw('user-uuid-1', { amount: 500 }) // Try to withdraw $500
      ).rejects.toThrow(InsufficientFundsError);
    });

    it('should throw WalletFrozenError for frozen wallet', async () => {
      walletRepoInstance.findByUserId.mockResolvedValue(mockFrozenWallet);

      await expect(
        walletService.withdraw('user-uuid-1', { amount: 100 })
      ).rejects.toThrow(WalletFrozenError);
    });

    it('should throw ValidationError for negative amount', async () => {
      walletRepoInstance.findByUserId.mockResolvedValue(mockWallet);

      await expect(
        walletService.withdraw('user-uuid-1', { amount: -50 })
      ).rejects.toThrow(ValidationError);
    });
  });

  // ===== TRANSFER TESTS =====
  describe('transfer()', () => {
    const receiverWallet = {
      ...mockWallet,
      id: 'wallet-uuid-2',
      userId: 'user-uuid-2',
      user: { id: 'user-uuid-2', name: 'Jane Doe', email: 'jane@example.com', status: 'ACTIVE' },
    };

    it('should throw ValidationError when sending to own wallet', async () => {
      walletRepoInstance.findByUserId.mockResolvedValue(mockWallet);

      await expect(
        walletService.transfer('user-uuid-1', {
          receiverWalletId: mockWallet.id, // Same wallet
          amount: 100,
        })
      ).rejects.toThrow(ValidationError);
    });

    it('should throw InsufficientFundsError when balance insufficient', async () => {
      walletRepoInstance.findByUserId.mockResolvedValue({
        ...mockWallet,
        balance: new Decimal(5),
      });
      walletRepoInstance.findByIdWithUser.mockResolvedValue(receiverWallet as any);

      await expect(
        walletService.transfer('user-uuid-1', {
          receiverWalletId: 'wallet-uuid-2',
          amount: 500,
        })
      ).rejects.toThrow(InsufficientFundsError);
    });

    it('should throw ValidationError for amount exceeding max limit', async () => {
      walletRepoInstance.findByUserId.mockResolvedValue(mockWallet);

      await expect(
        walletService.transfer('user-uuid-1', {
          receiverWalletId: 'wallet-uuid-2',
          amount: 999999, // Way above max
        })
      ).rejects.toThrow(ValidationError);
    });

    it('should throw NotFoundError if receiver wallet not found', async () => {
      walletRepoInstance.findByUserId.mockResolvedValue(mockWallet);
      walletRepoInstance.findByIdWithUser.mockResolvedValue(null);

      await expect(
        walletService.transfer('user-uuid-1', {
          receiverWalletId: 'non-existent-wallet',
          amount: 100,
        })
      ).rejects.toThrow(NotFoundError);
    });
  });
});
