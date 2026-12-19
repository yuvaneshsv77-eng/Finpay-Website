/**
 * Fraud Log Repository
 */

import { FraudLog, Prisma } from '../types/prisma-shim';
import { BaseRepository } from './base.repository';

export class FraudRepository extends BaseRepository {
  async create(data: {
    transactionId: string;
    reason: string;
    riskScore: number;
    details?: Record<string, unknown>;
  }): Promise<FraudLog> {
    return this.db.fraudLog.create({
      data: {
        transactionId: data.transactionId,
        reason: data.reason,
        riskScore: data.riskScore,
        details: data.details as Prisma.InputJsonValue,
      },
    });
  }

  async findAll(skip = 0, take = 20, resolved?: boolean): Promise<{ logs: FraudLog[]; total: number }> {
    const where: Prisma.FraudLogWhereInput = {
      ...(resolved !== undefined && { resolved }),
    };

    const [logs, total] = await Promise.all([
      this.db.fraudLog.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          transaction: {
            include: {
              senderWallet: { include: { user: { select: { id: true, name: true, email: true } } } },
            },
          },
        },
      }),
      this.db.fraudLog.count({ where }),
    ]);

    return { logs, total };
  }

  async countUnresolved(): Promise<number> {
    return this.db.fraudLog.count({ where: { resolved: false } });
  }

  async resolve(id: string, reviewedBy: string): Promise<FraudLog> {
    return this.db.fraudLog.update({
      where: { id },
      data: { resolved: true, reviewedBy },
    });
  }
}
