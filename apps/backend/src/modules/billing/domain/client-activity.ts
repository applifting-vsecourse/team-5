import { monthInAppZone } from '@/modules/billing/domain/tariff';
import { Identity } from '@/shared/auth/domain/identity';

export const isTrainerRole = (user: Identity): boolean =>
  user.role === 'trainer' || user.role === 'admin';

// A trainer's work with a client's dog in one month (#392). The dog services
// build it, and the repository writes it in the same transaction as the work
// itself, so a failed write leaves neither (see recordClientActivity).
//
// Counted actions:
//
//   plan work      goals (create, edit, delete, from a template), trainings
//                  and steps in the plan (create, edit, delete, reorder)
//   scheduling     planning a training on a date, including "Naplánovat znovu"
//   reacting       the trainer's message on a handler's training record
//
// Reading a dog, marking a record handled and private trainer notes do not
// count.
export type ClientActivity = {
  trainerId: string;
  dogId: string;
  // Calendar month in the app time zone, "YYYY-MM".
  month: string;
};

// Undefined when the user is not a trainer: a handler's own work is not a
// client relationship.
export const clientActivity = (
  user: Identity,
  dogId: string,
  now: Date = new Date(),
): ClientActivity | undefined =>
  isTrainerRole(user)
    ? { trainerId: user.id, dogId, month: monthInAppZone(now) }
    : undefined;
