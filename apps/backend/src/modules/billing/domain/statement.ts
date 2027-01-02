import { monthlyAmountCzk } from '@/modules/billing/domain/tariff';

// Simulated payment of a finished month (#393, ADR 0010).

export type PaymentAttemptStatus = 'SUCCEEDED' | 'DECLINED';

export type PaymentAttempt = {
  status: PaymentAttemptStatus;
  amountCzk: number;
  activeClients: number;
  createdAt: Date;
};

// PAID: a successful attempt exists. DUE: something to pay and not paid yet,
// possibly after declined attempts. NOTHING_DUE: the month cost 0 Kč.
export type StatementStatus = 'PAID' | 'DUE' | 'NOTHING_DUE';

export type MonthStatement = {
  month: string;
  activeClients: number;
  amountCzk: number;
  status: StatementStatus;
  paidAt: Date | null;
  // The latest declined attempt while the month is still unpaid.
  lastDeclinedAt: Date | null;
};

// `attempts` in any order. Once paid, the month shows what was paid: the
// stored amount never changes, even if activity for that month is added later.
export const toMonthStatement = (
  month: string,
  activeClients: number,
  attempts: PaymentAttempt[],
): MonthStatement => {
  const paid = attempts.find((attempt) => attempt.status === 'SUCCEEDED');
  if (paid) {
    return {
      month,
      activeClients: paid.activeClients,
      amountCzk: paid.amountCzk,
      status: 'PAID',
      paidAt: paid.createdAt,
      lastDeclinedAt: null,
    };
  }
  const amountCzk = monthlyAmountCzk(activeClients);
  const declinedAt = attempts
    .filter((attempt) => attempt.status === 'DECLINED')
    .map((attempt) => attempt.createdAt.getTime());
  return {
    month,
    activeClients,
    amountCzk,
    status: amountCzk > 0 ? 'DUE' : 'NOTHING_DUE',
    paidAt: null,
    lastDeclinedAt:
      declinedAt.length > 0 ? new Date(Math.max(...declinedAt)) : null,
  };
};
