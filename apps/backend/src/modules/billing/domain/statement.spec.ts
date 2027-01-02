import {
  PaymentAttempt,
  toMonthStatement,
} from '@/modules/billing/domain/statement';

const attempt = (
  status: PaymentAttempt['status'],
  createdAt: string,
  amountCzk = 294,
  activeClients = 9,
): PaymentAttempt => ({
  status,
  amountCzk,
  activeClients,
  createdAt: new Date(createdAt),
});

describe('toMonthStatement (#393)', () => {
  it('is due when something is owed and nothing was paid', () => {
    expect(toMonthStatement('2026-12', 9, [])).toEqual({
      month: '2026-12',
      activeClients: 9,
      amountCzk: 294,
      status: 'DUE',
      paidAt: null,
      lastDeclinedAt: null,
    });
  });

  it('is nothing due for a free month', () => {
    expect(toMonthStatement('2026-12', 3, [])).toMatchObject({
      amountCzk: 0,
      status: 'NOTHING_DUE',
    });
  });

  it('forgets a declined attempt once the month has become free', () => {
    // A client deleted their account after the decline: 3 clients are free.
    expect(
      toMonthStatement('2026-12', 3, [
        attempt('DECLINED', '2027-01-02T09:00:00Z'),
      ]),
    ).toMatchObject({ status: 'NOTHING_DUE', lastDeclinedAt: null });
  });

  it('stays due after declined attempts and reports the latest one', () => {
    const statement = toMonthStatement('2026-12', 9, [
      attempt('DECLINED', '2027-01-02T09:00:00Z'),
      attempt('DECLINED', '2027-01-02T10:00:00Z'),
    ]);
    expect(statement.status).toBe('DUE');
    expect(statement.lastDeclinedAt).toEqual(new Date('2027-01-02T10:00:00Z'));
  });

  it('shows the paid amount once paid, even if activity changed since', () => {
    const statement = toMonthStatement('2026-12', 12, [
      attempt('DECLINED', '2027-01-02T09:00:00Z'),
      attempt('SUCCEEDED', '2027-01-02T10:00:00Z', 294, 9),
    ]);
    expect(statement).toEqual({
      month: '2026-12',
      activeClients: 9,
      amountCzk: 294,
      status: 'PAID',
      paidAt: new Date('2027-01-02T10:00:00Z'),
      lastDeclinedAt: null,
    });
  });
});
