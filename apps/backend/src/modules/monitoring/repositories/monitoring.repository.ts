import { PrismaService } from '@/core/prisma/prisma.service';
import {
  ErrorLog,
  ErrorSource,
  Prisma,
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

  /**
   * Atomically reserves the 15-minute alert window for a fingerprint in a
   * single SQL statement so concurrent 5xx errors cannot dispatch duplicates.
   */
  async claimAlertWindow(
    fingerprint: string,
    now: Date,
    cooldownMs: number,
  ): Promise<boolean> {
    const cutoff = new Date(now.getTime() - cooldownMs);
    const rows = await this.prisma.$queryRaw<Array<{ shouldAlert: boolean }>>(
      Prisma.sql`
        INSERT INTO "error_alert_state" ("fingerprint", "lastAlertedAt", "occurrenceCount", "updatedAt")
        VALUES (${fingerprint}, ${now}, 1, ${now})
        ON CONFLICT ("fingerprint") DO UPDATE
        SET
          "lastAlertedAt" = CASE
            WHEN "error_alert_state"."lastAlertedAt" <= ${cutoff} THEN ${now}
            ELSE "error_alert_state"."lastAlertedAt"
          END,
          "occurrenceCount" = CASE
            WHEN "error_alert_state"."lastAlertedAt" <= ${cutoff} THEN 1
            ELSE "error_alert_state"."occurrenceCount" + 1
          END,
          "updatedAt" = ${now}
        RETURNING ("lastAlertedAt" = ${now} AND "occurrenceCount" = 1) AS "shouldAlert"
      `,
    );
    return Boolean(rows[0]?.shouldAlert);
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
