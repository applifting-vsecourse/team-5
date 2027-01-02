import { EmailService } from '@/core/email/interfaces/email-service.interface';
import { TrainerActivityRepository } from '@/modules/billing/repositories/trainer-activity.repository';
import { TrainerPaymentRepository } from '@/modules/billing/repositories/trainer-payment.repository';
import {
  monthLabelCs,
  PaymentService,
} from '@/modules/billing/services/payment.service';
import { Identity } from '@/shared/auth/domain/identity';
import { Config } from '@/shared/config/config.service';
import { ConflictException, ForbiddenException } from '@nestjs/common';
import { mock } from 'jest-mock-extended';

const trainer = new Identity('t1', 't1@example.test', 'Marek', 'trainer');
const handler = new Identity('h1', 'h1@example.test', 'Psovod', 'user');
// 00:30 on 1 January in Prague: December has just ended there.
const now = new Date('2026-12-31T23:30:00Z');
const paidAt = new Date('2027-01-01T08:00:00Z');
// The statement the trainer saw: December, 9 clients, 294 Kč.
const confirmed = { month: '2026-12', amountCzk: 294, activeClients: 9 };
const pay = (outcome: 'success' | 'decline') => ({ outcome, ...confirmed });

const setup = () => {
  const payments = mock<TrainerPaymentRepository>();
  const activity = mock<TrainerActivityRepository>();
  const email = mock<EmailService>();
  const config = { frontendUrl: 'https://app.test' } as Config;
  const service = new PaymentService(payments, activity, email, config);
  return { payments, activity, email, service };
};

describe('PaymentService (#393)', () => {
  it('bills the last finished month in Prague', async () => {
    const { payments, activity, service } = setup();
    activity.countActiveClients.mockResolvedValue(9);
    payments.findAttempts.mockResolvedValue([]);

    await expect(
      service.getPreviousMonthStatement(trainer, now),
    ).resolves.toMatchObject({
      month: '2026-12',
      amountCzk: 294,
      status: 'DUE',
    });
    expect(activity.countActiveClients).toHaveBeenCalledWith('t1', '2026-12');
    expect(payments.findAttempts).toHaveBeenCalledWith('t1', '2026-12');
  });

  it('stores a successful attempt and emails a confirmation', async () => {
    const { payments, activity, email, service } = setup();
    payments.recordAttempt.mockResolvedValue({
      kind: 'recorded',
      attempt: {
        status: 'SUCCEEDED',
        amountCzk: 294,
        activeClients: 9,
        createdAt: paidAt,
      },
    });
    activity.countActiveClients.mockResolvedValue(9);
    payments.findAttempts.mockResolvedValue([
      {
        status: 'SUCCEEDED',
        amountCzk: 294,
        activeClients: 9,
        createdAt: paidAt,
      },
    ]);

    const result = await service.payPreviousMonth(trainer, pay('success'), now);

    expect(payments.recordAttempt).toHaveBeenCalledWith(
      't1',
      '2026-12',
      'SUCCEEDED',
      { amountCzk: 294, activeClients: 9 },
    );
    expect(result).toMatchObject({
      status: 'SUCCEEDED',
      statement: { status: 'PAID', paidAt },
      emailSent: true,
    });
    expect(email.sendEmail).toHaveBeenCalledWith(
      't1@example.test',
      'Platba za prosinec 2026 proběhla',
      expect.stringContaining('294'),
    );
  });

  it('stores a declined attempt, leaves the month due and emails the failure', async () => {
    const { payments, activity, email, service } = setup();
    const declined = {
      status: 'DECLINED' as const,
      amountCzk: 294,
      activeClients: 9,
      createdAt: paidAt,
    };
    payments.recordAttempt.mockResolvedValue({
      kind: 'recorded',
      attempt: declined,
    });
    activity.countActiveClients.mockResolvedValue(9);
    payments.findAttempts.mockResolvedValue([declined]);

    const result = await service.payPreviousMonth(trainer, pay('decline'), now);

    expect(payments.recordAttempt).toHaveBeenCalledWith(
      't1',
      '2026-12',
      'DECLINED',
      { amountCzk: 294, activeClients: 9 },
    );
    expect(result).toMatchObject({
      status: 'DECLINED',
      statement: { status: 'DUE', lastDeclinedAt: paidAt },
    });
    expect(email.sendEmail).toHaveBeenCalledWith(
      't1@example.test',
      'Platba za prosinec 2026 se nezdařila',
      expect.stringContaining('https://app.test/account'),
    );
  });

  it('keeps the payment when the email cannot be sent', async () => {
    const { payments, activity, email, service } = setup();
    const succeeded = {
      status: 'SUCCEEDED' as const,
      amountCzk: 294,
      activeClients: 9,
      createdAt: paidAt,
    };
    payments.recordAttempt.mockResolvedValue({
      kind: 'recorded',
      attempt: succeeded,
    });
    activity.countActiveClients.mockResolvedValue(9);
    payments.findAttempts.mockResolvedValue([succeeded]);
    email.sendEmail.mockRejectedValue(new Error('SMTP down'));

    await expect(
      service.payPreviousMonth(trainer, pay('success'), now),
    ).resolves.toMatchObject({
      statement: { status: 'PAID' },
      emailSent: false,
    });
  });

  it('answers without the email when the mail provider hangs', async () => {
    jest.useFakeTimers();
    try {
      const { payments, activity, email, service } = setup();
      const succeeded = {
        status: 'SUCCEEDED' as const,
        amountCzk: 294,
        activeClients: 9,
        createdAt: paidAt,
      };
      payments.recordAttempt.mockResolvedValue({
        kind: 'recorded',
        attempt: succeeded,
      });
      activity.countActiveClients.mockResolvedValue(9);
      payments.findAttempts.mockResolvedValue([succeeded]);
      email.sendEmail.mockReturnValue(new Promise(() => {}));

      const result = service.payPreviousMonth(trainer, pay('success'), now);
      await jest.advanceTimersByTimeAsync(5_000);

      await expect(result).resolves.toMatchObject({
        statement: { status: 'PAID' },
        emailSent: false,
      });
    } finally {
      jest.useRealTimers();
    }
  });

  it('greets a trainer without a name by their email', async () => {
    const { payments, activity, email, service } = setup();
    const declined = {
      status: 'DECLINED' as const,
      amountCzk: 294,
      activeClients: 9,
      createdAt: paidAt,
    };
    payments.recordAttempt.mockResolvedValue({
      kind: 'recorded',
      attempt: declined,
    });
    activity.countActiveClients.mockResolvedValue(9);
    payments.findAttempts.mockResolvedValue([declined]);
    const unnamed = new Identity('t2', 't2@example.test', '  ', 'trainer');

    await service.payPreviousMonth(unnamed, pay('decline'), now);

    const html = email.sendEmail.mock.calls[0]?.[2] ?? '';
    expect(html).toContain('t2@example.test');
    expect(html).not.toMatch(/Dobrý den,(\s|<!-- -->)*,/);
  });

  it('refuses to pay a month twice', async () => {
    const { payments, email, service } = setup();
    payments.recordAttempt.mockResolvedValue({ kind: 'already-paid' });

    await expect(
      service.payPreviousMonth(trainer, pay('success'), now),
    ).rejects.toThrow(ConflictException);
    expect(email.sendEmail).not.toHaveBeenCalled();
  });

  it('refuses to pay a free month', async () => {
    const { payments, service } = setup();
    payments.recordAttempt.mockResolvedValue({ kind: 'nothing-due' });

    await expect(
      service.payPreviousMonth(trainer, pay('success'), now),
    ).rejects.toThrow(ConflictException);
  });

  it('refuses a statement of a month that has rolled over, before storing anything', async () => {
    const { payments, email, service } = setup();
    // Shown at 23:59:59 on 31 January (December), confirmed after midnight.
    const afterMidnight = new Date('2027-01-31T23:00:01Z');

    await expect(
      service.payPreviousMonth(trainer, pay('success'), afterMidnight),
    ).rejects.toThrow(ConflictException);
    expect(payments.recordAttempt).not.toHaveBeenCalled();
    expect(email.sendEmail).not.toHaveBeenCalled();
  });

  it('refuses when the amount changed under the lock, and sends no email', async () => {
    const { payments, email, service } = setup();
    payments.recordAttempt.mockResolvedValue({ kind: 'stale' });

    await expect(
      service.payPreviousMonth(trainer, pay('success'), now),
    ).rejects.toThrow(ConflictException);
    expect(email.sendEmail).not.toHaveBeenCalled();
  });

  it('refuses a handler', async () => {
    const { payments, service } = setup();

    await expect(
      service.getPreviousMonthStatement(handler, now),
    ).rejects.toThrow(ForbiddenException);
    await expect(
      service.payPreviousMonth(handler, pay('success'), now),
    ).rejects.toThrow(ForbiddenException);
    expect(payments.recordAttempt).not.toHaveBeenCalled();
  });

  it('names the month in Czech', () => {
    expect(monthLabelCs('2026-12')).toBe('prosinec 2026');
  });
});
