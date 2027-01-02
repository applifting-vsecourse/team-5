import { PrismaService } from '@/core/prisma/prisma.service';
import {
  PaymentAttempt,
  PaymentAttemptStatus,
} from '@/modules/billing/domain/statement';
import { monthlyAmountCzk } from '@/modules/billing/domain/tariff';
import { Injectable } from '@nestjs/common';

export type RecordAttemptResult =
  | { kind: 'recorded'; attempt: PaymentAttempt }
  | { kind: 'already-paid' }
  | { kind: 'nothing-due' }
  | { kind: 'stale' };

// What the trainer saw on the statement when they confirmed the payment.
export type ConfirmedStatement = { amountCzk: number; activeClients: number };

const attemptSelect = {
  status: true,
  amountCzk: true,
  activeClients: true,
  createdAt: true,
} as const;

@Injectable()
export class TrainerPaymentRepository {
  constructor(private readonly prisma: PrismaService) {}

  findAttempts(trainerId: string, month: string): Promise<PaymentAttempt[]> {
    return this.prisma.trainerPayment.findMany({
      where: { trainerId, month },
      select: attemptSelect,
      orderBy: { createdAt: 'desc' },
    });
  }

  // Stores one attempt with the amount computed from the month's activity at
  // this moment, but only if it is still what the trainer confirmed: 'stale'
  // when a client's activity disappeared in between. The trainer's row is
  // locked so two concurrent "pay" clicks cannot both succeed: the second one
  // sees the first as already paid.
  recordAttempt(
    trainerId: string,
    month: string,
    status: PaymentAttemptStatus,
    confirmed: ConfirmedStatement,
  ): Promise<RecordAttemptResult> {
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "user" WHERE "id" = ${trainerId} FOR UPDATE`;
      const paid = await tx.trainerPayment.findFirst({
        where: { trainerId, month, status: 'SUCCEEDED' },
        select: { id: true },
      });
      if (paid) return { kind: 'already-paid' as const };
      const activeClients = await tx.trainerClientActivity.count({
        where: { trainerId, month },
      });
      const amountCzk = monthlyAmountCzk(activeClients);
      if (amountCzk === 0) return { kind: 'nothing-due' as const };
      if (
        amountCzk !== confirmed.amountCzk ||
        activeClients !== confirmed.activeClients
      ) {
        return { kind: 'stale' as const };
      }
      const attempt = await tx.trainerPayment.create({
        data: { trainerId, month, amountCzk, activeClients, status },
        select: attemptSelect,
      });
      return { kind: 'recorded' as const, attempt };
    });
  }
}
