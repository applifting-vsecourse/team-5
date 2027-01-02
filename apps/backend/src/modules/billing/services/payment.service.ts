import { EmailService } from '@/core/email/interfaces/email-service.interface';
import { renderEmail } from '@/core/email/render';
import {
  getTrainerPaymentSubject,
  TrainerPaymentEmail,
} from '@/core/email/templates/trainer-payment';
import {
  MonthStatement,
  PaymentAttempt,
  PaymentAttemptStatus,
  toMonthStatement,
} from '@/modules/billing/domain/statement';
import { monthInAppZone, previousMonth } from '@/modules/billing/domain/tariff';
import { TrainerActivityRepository } from '@/modules/billing/repositories/trainer-activity.repository';
import { TrainerPaymentRepository } from '@/modules/billing/repositories/trainer-payment.repository';
import { isTrainerRole } from '@/modules/billing/services/trainer-activity.service';
import { Identity } from '@/shared/auth/domain/identity';
import { Config } from '@/shared/config/config.service';
import {
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  Logger,
} from '@nestjs/common';

export type PaymentOutcome = 'success' | 'decline';

export type PaymentResult = {
  status: PaymentAttemptStatus;
  statement: MonthStatement;
};

// "2026-12" → "prosinec 2026"
export const monthLabelCs = (month: string): string =>
  new Date(`${month}-01T12:00:00Z`).toLocaleDateString('cs-CZ', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });

const formatCzk = (amount: number): string =>
  `${new Intl.NumberFormat('cs-CZ').format(amount)} Kč`;

const assertTrainer = (user: Identity): void => {
  if (!isTrainerRole(user)) {
    throw new ForbiddenException('Only a trainer has a tariff');
  }
};

// Simulated payment of the last finished month (#393, ADR 0010). The trainer
// pays in arrears: the current month is still running, the previous one has
// a final amount. No money moves; the trainer chooses the outcome.
@Injectable()
export class PaymentService {
  private readonly logger = new Logger(PaymentService.name);

  constructor(
    private readonly payments: TrainerPaymentRepository,
    private readonly activity: TrainerActivityRepository,
    @Inject('EmailService') private readonly emailService: EmailService,
    private readonly config: Config,
  ) {}

  async getPreviousMonthStatement(
    user: Identity,
    now: Date = new Date(),
  ): Promise<MonthStatement> {
    assertTrainer(user);
    const month = previousMonth(monthInAppZone(now));
    const [activeClients, attempts] = await Promise.all([
      this.activity.countActiveClients(user.id, month),
      this.payments.findAttempts(user.id, month),
    ]);
    return toMonthStatement(month, activeClients, attempts);
  }

  async payPreviousMonth(
    user: Identity,
    outcome: PaymentOutcome,
    now: Date = new Date(),
  ): Promise<PaymentResult> {
    assertTrainer(user);
    const month = previousMonth(monthInAppZone(now));
    const result = await this.payments.recordAttempt(
      user.id,
      month,
      outcome === 'success' ? 'SUCCEEDED' : 'DECLINED',
    );
    if (result.kind === 'already-paid') {
      throw new ConflictException('The month is already paid');
    }
    if (result.kind === 'nothing-due') {
      throw new ConflictException('There is nothing to pay for the month');
    }
    await this.sendConfirmation(user, month, result.attempt);
    return {
      status: result.attempt.status,
      statement: await this.getPreviousMonthStatement(user, now),
    };
  }

  // The attempt is stored whatever happens to the email: a mail outage must
  // not turn a successful payment into an error for the trainer.
  private async sendConfirmation(
    user: Identity,
    month: string,
    attempt: PaymentAttempt,
  ): Promise<void> {
    const succeeded = attempt.status === 'SUCCEEDED';
    const monthLabel = monthLabelCs(month);
    try {
      const html = await renderEmail(TrainerPaymentEmail, {
        succeeded,
        recipientName: user.name ?? user.email,
        monthLabel,
        activeClients: attempt.activeClients,
        amountLabel: formatCzk(attempt.amountCzk),
        accountUrl: `${this.config.frontendUrl}/account`,
      });
      await this.emailService.sendEmail(
        user.email,
        getTrainerPaymentSubject({ succeeded, monthLabel }),
        html,
      );
    } catch (error) {
      this.logger.error(
        `Failed to send payment email to trainer ${user.id} for ${month}`,
        error instanceof Error ? error.stack : String(error),
      );
    }
  }
}
