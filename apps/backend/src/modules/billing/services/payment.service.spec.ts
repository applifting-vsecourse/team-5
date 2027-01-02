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

    const result = await service.payPreviousMonth(trainer, 'success', now);

    expect(payments.recordAttempt).toHaveBeenCalledWith(
      't1',
      '2026-12',
      'SUCCEEDED',
    );
    expect(result).toMatchObject({
      status: 'SUCCEEDED',
      statement: { status: 'PAID', paidAt },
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

    const result = await service.payPreviousMonth(trainer, 'decline', now);

    expect(payments.recordAttempt).toHaveBeenCalledWith(
      't1',
      '2026-12',
      'DECLINED',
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
      service.payPreviousMonth(trainer, 'success', now),
    ).resolves.toMatchObject({ statement: { status: 'PAID' } });
  });

  it('refuses to pay a month twice', async () => {
    const { payments, email, service } = setup();
    payments.recordAttempt.mockResolvedValue({ kind: 'already-paid' });

    await expect(
      service.payPreviousMonth(trainer, 'success', now),
    ).rejects.toThrow(ConflictException);
    expect(email.sendEmail).not.toHaveBeenCalled();
  });

  it('refuses to pay a free month', async () => {
    const { payments, service } = setup();
    payments.recordAttempt.mockResolvedValue({ kind: 'nothing-due' });

    await expect(
      service.payPreviousMonth(trainer, 'success', now),
    ).rejects.toThrow(ConflictException);
  });

  it('refuses a handler', async () => {
    const { payments, service } = setup();

    await expect(
      service.getPreviousMonthStatement(handler, now),
    ).rejects.toThrow(ForbiddenException);
    await expect(
      service.payPreviousMonth(handler, 'success', now),
    ).rejects.toThrow(ForbiddenException);
    expect(payments.recordAttempt).not.toHaveBeenCalled();
  });

  it('names the month in Czech', () => {
    expect(monthLabelCs('2026-12')).toBe('prosinec 2026');
  });
});
