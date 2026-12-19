/**
 * Admin Service - Dashboard and admin operations
 */

import { UserRepository } from '../repositories/user.repository';
import { WalletRepository } from '../repositories/wallet.repository';
import { TransactionRepository } from '../repositories/transaction.repository';
import { FraudRepository } from '../repositories/fraud.repository';
import { IDashboardStats } from '../interfaces';
import { cache, CacheKeys, CacheTTL } from '../config/redis';
import { UserStatus } from '../types/prisma-shim';

const userRepo = new UserRepository();
const walletRepo = new WalletRepository();
const txnRepo = new TransactionRepository();
const fraudRepo = new FraudRepository();

export class AdminService {
  /**
   * Get admin dashboard statistics
   * Cached for 5 minutes to reduce DB load
   */
  async getDashboard(): Promise<IDashboardStats> {
    const cached = (await cache.get(CacheKeys.dashboard())) as IDashboardStats | null;
    if (cached) return cached;

    const [
      totalUsers,
      blockedAccounts,
      totalWallets,
      todayTransactions,
      failedTransactions,
      pendingTransactions,
      fraudAlerts,
      totalRevenue,
    ] = await Promise.all([
      userRepo.countTotal(),
      userRepo.countByStatus(UserStatus.BLOCKED),
      walletRepo.countTotal(),
      txnRepo.countToday(),
      txnRepo.countFailedToday(),
      txnRepo.countPending(),
      fraudRepo.countUnresolved(),
      txnRepo.sumRevenue(),
    ]);

    const stats: IDashboardStats = {
      totalUsers,
      totalRevenue,
      todayTransactions,
      failedTransactions,
      blockedAccounts,
      totalWallets,
      pendingTransactions,
      fraudAlerts,
    };

    await cache.set(CacheKeys.dashboard(), stats, CacheTTL.MEDIUM);

    return stats;
  }
}
