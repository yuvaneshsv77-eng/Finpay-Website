/**
 * Transaction Repository - Database operations for Transactions
 */

import { Transaction, TransactionType, TransactionStatus, Prisma } from '../types/prisma-shim';
import { BaseRepository } from './base.repository';
import { ITransactionFilter } from '../interfaces';
import { startOfDay, endOfDay } from '../utils/helpers';

export class TransactionRepository extends BaseRepository {
  /**
   * Find transaction by ID
   */
  async findById(id: string): Promise<Transaction | null> {
    return this.db.transaction.findUnique({
      where: { id },
      include: {
        senderWallet: { include: { user: { select: { id: true, name: true, email: true } } } },
        receiverWallet: { include: { user: { select: { id: true, name: true, email: true } } } },
        fraudLog: true,
      },
    });
  }

  /**
   * Find transaction by reference ID
   */
  async findByReferenceId(referenceId: string): Promise<Transaction | null> {
    return this.db.transaction.findUnique({ where: { referenceId } });
  }

  /**
   * Create a new transaction within a Prisma transaction (ACID)
   */
  async create(
    data: {
      senderWalletId: string;
      receiverWalletId: string;
      amount: number;
      fee?: number;
      type: TransactionType;
      status?: TransactionStatus;
      description?: string;
      metadata?: Record<string, unknown>;
    },
    tx?: Prisma.TransactionClient
  ): Promise<Transaction> {
    const client = tx || this.db;
    return client.transaction.create({
      data: {
        senderWalletId: data.senderWalletId,
        receiverWalletId: data.receiverWalletId,
        amount: data.amount,
        fee: data.fee || 0,
        type: data.type,
        status: data.status || TransactionStatus.PENDING,
        description: data.description,
        metadata: data.metadata as Prisma.InputJsonValue,
      },
    });
  }

  /**
   * Update transaction status
   */
  async updateStatus(
    id: string,
    status: TransactionStatus,
    tx?: Prisma.TransactionClient
  ): Promise<Transaction> {
    const client = tx || this.db;
    return client.transaction.update({
      where: { id },
      data: { status },
    });
  }

  /**
   * Find transactions for a wallet with filters
   */
  async findByWallet(
    walletId: string,
    filter: ITransactionFilter
  ): Promise<{ transactions: Transaction[]; total: number }> {
    const page = filter.page || 1;
    const limit = filter.limit || 10;
    const skip = (page - 1) * limit;

    const where: Prisma.TransactionWhereInput = {
      OR: [{ senderWalletId: walletId }, { receiverWalletId: walletId }],
      ...(filter.type && { type: filter.type }),
      ...(filter.status && { status: filter.status }),
      ...(filter.minAmount && { amount: { gte: filter.minAmount } }),
      ...(filter.maxAmount && { amount: { lte: filter.maxAmount } }),
      ...(filter.startDate &&
        filter.endDate && {
          createdAt: { gte: filter.startDate, lte: filter.endDate },
        }),
      ...(filter.search && {
        OR: [
          { referenceId: { contains: filter.search } },
          { description: { contains: filter.search } },
        ],
      }),
    };

    const orderBy: Prisma.TransactionOrderByWithRelationInput = {
      [filter.sortBy || 'createdAt']: filter.sortOrder || 'desc',
    };

    const [transactions, total] = await Promise.all([
      this.db.transaction.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        include: {
          senderWallet: { include: { user: { select: { id: true, name: true } } } },
          receiverWallet: { include: { user: { select: { id: true, name: true } } } },
        },
      }),
      this.db.transaction.count({ where }),
    ]);

    return { transactions, total };
  }

  /**
   * Count transactions by a wallet in the last N minutes (for fraud detection)
   */
  async countRecentByWallet(walletId: string, minutes: number): Promise<number> {
    const since = new Date(Date.now() - minutes * 60 * 1000);
    return this.db.transaction.count({
      where: {
        senderWalletId: walletId,
        createdAt: { gte: since },
        status: { not: TransactionStatus.FAILED },
      },
    });
  }

  /**
   * Count all today's transactions
   */
  async countToday(): Promise<number> {
    return this.db.transaction.count({
      where: { createdAt: { gte: startOfDay(), lte: endOfDay() } },
    });
  }

  /**
   * Count failed transactions today
   */
  async countFailedToday(): Promise<number> {
    return this.db.transaction.count({
      where: {
        status: TransactionStatus.FAILED,
        createdAt: { gte: startOfDay(), lte: endOfDay() },
      },
    });
  }

  /**
   * Sum total revenue (completed transactions) for admin dashboard
   */
  async sumRevenue(): Promise<number> {
    const result = await this.db.transaction.aggregate({
      _sum: { fee: true },
      where: { status: TransactionStatus.COMPLETED },
    });
    return result._sum.fee?.toNumber() || 0;
  }

  /**
   * Count pending transactions
   */
  async countPending(): Promise<number> {
    return this.db.transaction.count({
      where: { status: TransactionStatus.PENDING },
    });
  }
}
