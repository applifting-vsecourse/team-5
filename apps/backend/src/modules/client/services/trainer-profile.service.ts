import {
  normalizeTrainerProfile,
  TrainerProfile,
} from '@/modules/client/domain/trainer-profile';
import { TrainerProfileRepository } from '@/modules/client/repositories/trainer-profile.repository';
import { Identity } from '@/shared/auth/domain/identity';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class TrainerProfileService {
  constructor(private readonly repository: TrainerProfileRepository) {}

  getOwnProfile(trainer: Identity): Promise<TrainerProfile> {
    return this.repository.findByTrainerId(trainer.id);
  }

  updateOwnProfile(
    trainer: Identity,
    input: {
      disciplines?: string[] | null;
      bio?: string | null;
      contact?: string | null;
    },
  ): Promise<TrainerProfile> {
    return this.repository.save(trainer.id, normalizeTrainerProfile(input));
  }

  async getProfileFor(
    viewer: Identity,
    trainerId: string,
  ): Promise<TrainerProfile> {
    if (
      viewer.id !== trainerId &&
      !(await this.repository.isVisibleTo(trainerId, viewer.id))
    ) {
      throw new NotFoundException('Trenér nebyl nalezen');
    }
    return this.repository.findByTrainerId(trainerId);
  }
}
