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
type StatementStatus = 'PAID' | 'DUE' | 'NOTHING_DUE';

export type MonthStatement = {
  month: string;
  activeClients: number;
  amountCzk: number;
  status: StatementStatus;
  paidAt: Date | null;
  // The latest declined attempt while the month is still due. Null once
  // there is nothing to pay, e.g. a client deleted their account after a
  // declined attempt and the month became free.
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
  if (amountCzk === 0) {
    return {
      month,
      activeClients,
      amountCzk,
      status: 'NOTHING_DUE',
      paidAt: null,
      lastDeclinedAt: null,
    };
  }
  const lastDeclinedAt = attempts.reduce<Date | null>(
    (latest, attempt) =>
      attempt.status === 'DECLINED' && (!latest || attempt.createdAt > latest)
        ? attempt.createdAt
        : latest,
    null,
  );
  return {
    month,
    activeClients,
    amountCzk,
    status: 'DUE',
    paidAt: null,
    lastDeclinedAt,
  };
};
