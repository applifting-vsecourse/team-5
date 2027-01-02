import { monthInAppZone } from '@/modules/billing/domain/tariff';
import { TrainerActivityRepository } from '@/modules/billing/repositories/trainer-activity.repository';
import { Identity } from '@/shared/auth/domain/identity';
import { Injectable } from '@nestjs/common';

export const isTrainerRole = (user: Identity): boolean =>
  user.role === 'trainer' || user.role === 'admin';

// Records that a trainer worked with a client (#392). Called by the dog
// services after a counted action succeeds:
//
//   plan work      goals (create, edit, delete, from a template), trainings
//                  and steps in the plan (create, edit, delete, reorder)
//   scheduling     planning a training on a date, including "Naplánovat znovu"
//   reacting       the trainer's message on a handler's training record
//
// Reading a dog, marking a record handled and private trainer notes do not
// count.
@Injectable()
export class TrainerActivityService {
  constructor(private readonly repository: TrainerActivityRepository) {}

  async recordWorkOnDog(
    user: Identity,
    dogId: string,
    now: Date = new Date(),
  ): Promise<void> {
    if (!isTrainerRole(user)) return;
    await this.repository.recordWorkOnDog(user.id, dogId, monthInAppZone(now));
  }
}
