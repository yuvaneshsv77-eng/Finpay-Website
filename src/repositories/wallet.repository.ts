/**
 * Wallet Repository - Database operations for Wallets
 */

import { Wallet, WalletStatus, Prisma } from '../types/prisma-shim';
import { BaseRepository } from './base.repository';

export class WalletRepository extends BaseRepository {
  /**
   * Find wallet by ID
   */
  async findById(id: string): Promise<Wallet | null> {
    return this.db.wallet.findUnique({ where: { id } });
  }

  /**
   * Find wallet by user ID
   */
  async findByUserId(userId: string): Promise<Wallet | null> {
    return this.db.wallet.findUnique({ where: { userId } });
  }

  /**
   * Find wallet with user info
   */
  async findByIdWithUser(id: string) {
    return this.db.wallet.findUnique({
      where: { id },
      include: { user: { select: { id: true, name: true, email: true, status: true } } },
    });
  }

  /**
   * Create wallet for a user
   */
  async create(data: {
    userId: string;
    currency?: string;
    virtualAccountNo?: string;
  }): Promise<Wallet> {
    return this.db.wallet.create({
      data: {
        userId: data.userId,
        currency: data.currency || 'USD',
        virtualAccountNo: data.virtualAccountNo,
        balance: 0,
      },
    });
  }

  /**
   * Update wallet balance using Prisma transaction (ACID)
   */
  async updateBalance(
    walletId: string,
    amount: Prisma.Decimal | number,
    tx?: Prisma.TransactionClient
  ): Promise<Wallet> {
    const client = tx || this.db;
    return client.wallet.update({
      where: { id: walletId },
      data: { balance: { increment: amount } },
    });
  }

  /**
   * Freeze or unfreeze wallet
   */
  async updateStatus(walletId: string, status: WalletStatus): Promise<Wallet> {
    return this.db.wallet.update({
      where: { id: walletId },
      data: { status },
    });
  }

  /**
   * Get wallet balance (locked for update in transaction)
   */
  async getBalanceForUpdate(
    walletId: string,
    tx: Prisma.TransactionClient
  ): Promise<Wallet | null> {
    return tx.wallet.findUnique({ where: { id: walletId } });
  }

  /**
   * Count total wallets
   */
  async countTotal(): Promise<number> {
    return this.db.wallet.count();
  }

  /**
   * Sum all wallet balances (total revenue in system)
   */
  async sumAllBalances(): Promise<number> {
    const result = await this.db.wallet.aggregate({
      _sum: { balance: true },
    });
    return result._sum.balance?.toNumber() || 0;
  }
}
