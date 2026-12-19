/**
 * Audit Log Repository
 */

import { AuditLog, Prisma } from '../types/prisma-shim';
import { BaseRepository } from './base.repository';
import { ICreateAuditLogDTO } from '../interfaces';

export class AuditRepository extends BaseRepository {
  async create(data: ICreateAuditLogDTO): Promise<AuditLog> {
    return this.db.auditLog.create({
      data: {
        action: data.action,
        entity: data.entity,
        entityId: data.entityId,
        performedBy: data.performedBy,
        ipAddress: data.ipAddress,
        userAgent: data.userAgent,
        details: data.details as Prisma.InputJsonValue,
      },
    });
  }

  async findByUser(
    userId: string,
    skip = 0,
    take = 20
  ): Promise<{ logs: AuditLog[]; total: number }> {
    const where = { performedBy: userId };
    const [logs, total] = await Promise.all([
      this.db.auditLog.findMany({
        where,
        skip,
        take,
        orderBy: { timestamp: 'desc' },
      }),
      this.db.auditLog.count({ where }),
    ]);
    return { logs, total };
  }

  async findAll(
    skip = 0,
    take = 20
  ): Promise<{ logs: AuditLog[]; total: number }> {
    const [logs, total] = await Promise.all([
      this.db.auditLog.findMany({
        skip,
        take,
        orderBy: { timestamp: 'desc' },
        include: {
          user: { select: { id: true, name: true, email: true, role: true } },
        },
      }),
      this.db.auditLog.count(),
    ]);
    return { logs, total };
  }
}
