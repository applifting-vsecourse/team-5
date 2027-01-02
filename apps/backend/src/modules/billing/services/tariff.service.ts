import {
  monthInAppZone,
  toTrainerTariff,
  TrainerTariff,
} from '@/modules/billing/domain/tariff';
import { TrainerActivityRepository } from '@/modules/billing/repositories/trainer-activity.repository';
import { isTrainerRole } from '@/modules/billing/services/trainer-activity.service';
import { Identity } from '@/shared/auth/domain/identity';
import { ForbiddenException, Injectable } from '@nestjs/common';

@Injectable()
export class TariffService {
  constructor(private readonly repository: TrainerActivityRepository) {}

  // The current month's active clients and amount. A new month starts from
  // zero because activity is stored per month.
  async getCurrentTariff(
    user: Identity,
    now: Date = new Date(),
  ): Promise<TrainerTariff> {
    if (!isTrainerRole(user)) {
      throw new ForbiddenException('Only a trainer has a tariff');
    }
    const month = monthInAppZone(now);
    return toTrainerTariff(
      month,
      await this.repository.countActiveClients(user.id, month),
    );
  }
}
