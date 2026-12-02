import { PrismaService } from '@/core/prisma/prisma.service';
import {
  ErrorAlertState,
  ErrorLog,
  ErrorSource,
} from '@/generated/prisma/client';
import { Injectable } from '@nestjs/common';

export interface CreateErrorLogInput {
  source: ErrorSource;
  fingerprint: string;
  statusCode: number | null;
  method: string | null;
  path: string;
  message: string;
  stack: string | null;
  userId: string | null;
  createdAt?: Date;
}

@Injectable()
export class MonitoringRepository {
  constructor(private readonly prisma: PrismaService) {}

  async createErrorLog(data: CreateErrorLogInput): Promise<ErrorLog> {
    return this.prisma.errorLog.create({
      data: {
        source: data.source,
        fingerprint: data.fingerprint,
        statusCode: data.statusCode,
        method: data.method,
        path: data.path,
        message: data.message,
        stack: data.stack,
        userId: data.userId,
        ...(data.createdAt ? { createdAt: data.createdAt } : {}),
      },
    });
  }

  async findAlertState(fingerprint: string): Promise<ErrorAlertState | null> {
    return this.prisma.errorAlertState.findUnique({
      where: { fingerprint },
    });
  }

  async recordAlertSent(
    fingerprint: string,
    lastAlertedAt: Date,
  ): Promise<ErrorAlertState> {
    return this.prisma.errorAlertState.upsert({
      where: { fingerprint },
      create: {
        fingerprint,
        lastAlertedAt,
        occurrenceCount: 1,
      },
      update: {
        lastAlertedAt,
        occurrenceCount: 1,
      },
    });
  }

  async incrementAlertOccurrence(fingerprint: string): Promise<void> {
    await this.prisma.errorAlertState.update({
      where: { fingerprint },
      data: {
        occurrenceCount: { increment: 1 },
      },
    });
  }

  async deleteOldErrorLogs(cutoff: Date): Promise<number> {
    const result = await this.prisma.errorLog.deleteMany({
      where: {
        createdAt: { lt: cutoff },
      },
    });
    return result.count;
  }

  async findRecentErrors(limit: number): Promise<ErrorLog[]> {
    return this.prisma.errorLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  }
}
