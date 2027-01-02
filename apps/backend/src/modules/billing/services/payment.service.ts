import { EmailService } from '@/core/email/interfaces/email-service.interface';
import { renderEmail } from '@/core/email/render';
import {
  getTrainerPaymentSubject,
  TrainerPaymentEmail,
} from '@/core/email/templates/trainer-payment';
import { isTrainerRole } from '@/modules/billing/domain/client-activity';
import {
  MonthStatement,
  PaymentAttempt,
  PaymentAttemptStatus,
  toMonthStatement,
} from '@/modules/billing/domain/statement';
import { monthInAppZone, previousMonth } from '@/modules/billing/domain/tariff';
import { TrainerActivityRepository } from '@/modules/billing/repositories/trainer-activity.repository';
import { TrainerPaymentRepository } from '@/modules/billing/repositories/trainer-payment.repository';
import { Identity } from '@/shared/auth/domain/identity';
import { Config } from '@/shared/config/config.service';
import {
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  Logger,
} from '@nestjs/common';

type PaymentOutcome = 'success' | 'decline';

// The outcome the trainer chose and the statement they confirmed.
export type PaymentRequest = {
  outcome: PaymentOutcome;
  month: string;
  amountCzk: number;
  activeClients: number;
};

export type PaymentResult = {
  status: PaymentAttemptStatus;
  statement: MonthStatement;
  // Whether the confirmation email was handed to the mail provider. The
  // attempt is stored either way.
  emailSent: boolean;
};

// The confirmation is sent before the response, so a slow mail provider must
// not hold the trainer's request: after this the payment answers without it.
const EMAIL_HANDOFF_TIMEOUT_MS = 5_000;

const STALE_STATEMENT =
  'The statement has changed since it was shown; reload it and confirm again';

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
    request: PaymentRequest,
    now: Date = new Date(),
  ): Promise<PaymentResult> {
    assertTrainer(user);
    const month = previousMonth(monthInAppZone(now));
    // The trainer confirmed a statement shown before midnight of the 1st:
    // that month is no longer the one being billed.
    if (request.month !== month) throw new ConflictException(STALE_STATEMENT);
    const result = await this.payments.recordAttempt(
      user.id,
      month,
      request.outcome === 'success' ? 'SUCCEEDED' : 'DECLINED',
      { amountCzk: request.amountCzk, activeClients: request.activeClients },
    );
    if (result.kind === 'already-paid') {
      throw new ConflictException('The month is already paid');
    }
    if (result.kind === 'nothing-due') {
      throw new ConflictException('There is nothing to pay for the month');
    }
    if (result.kind === 'stale') throw new ConflictException(STALE_STATEMENT);
    const emailSent = await this.sendConfirmation(user, month, result.attempt);
    return {
      status: result.attempt.status,
      statement: await this.getPreviousMonthStatement(user, now),
      emailSent,
    };
  }

  // The attempt is stored whatever happens to the email: a mail outage must
  // not turn a successful payment into an error for the trainer.
  private async sendConfirmation(
    user: Identity,
    month: string,
    attempt: PaymentAttempt,
  ): Promise<boolean> {
    const succeeded = attempt.status === 'SUCCEEDED';
    const monthLabel = monthLabelCs(month);
    try {
      const html = await renderEmail(TrainerPaymentEmail, {
        succeeded,
        recipientName: user.name?.trim() || user.email,
        monthLabel,
        activeClients: attempt.activeClients,
        amountLabel: formatCzk(attempt.amountCzk),
        accountUrl: `${this.config.frontendUrl}/account`,
      });
      let timer: NodeJS.Timeout | undefined;
      const timeout = new Promise<never>((_, reject) => {
        timer = setTimeout(
          () => reject(new Error('Mail provider did not answer in time')),
          EMAIL_HANDOFF_TIMEOUT_MS,
        );
      });
      try {
        await Promise.race([
          this.emailService.sendEmail(
            user.email,
            getTrainerPaymentSubject({ succeeded, monthLabel }),
            html,
          ),
          timeout,
        ]);
      } finally {
        clearTimeout(timer);
      }
      return true;
    } catch (error) {
      this.logger.error(
        `Failed to send payment email to trainer ${user.id} for ${month}`,
        error instanceof Error ? error.stack : String(error),
      );
      return false;
    }
  }
}
