import {
  HANDLER_ONBOARDING_STEPS,
  OnboardingStep,
  TRAINER_ONBOARDING_STEPS,
} from '@/modules/onboarding/domain/onboarding-step';
import { OnboardingRepository } from '@/modules/onboarding/repositories/onboarding.repository';
import { Identity } from '@/shared/auth/domain/identity';
import { Injectable } from '@nestjs/common';

@Injectable()
export class OnboardingService {
  constructor(private readonly repository: OnboardingRepository) {}

  async getSteps(user: Identity): Promise<OnboardingStep[]> {
    if (user.role === 'trainer' || user.role === 'admin') {
      const progress = await this.repository.getTrainerProgress(user.id);
      return TRAINER_ONBOARDING_STEPS.map((id) => ({
        id,
        isDone: progress[id],
      }));
    }
    const progress = await this.repository.getHandlerProgress(user.id);
    return HANDLER_ONBOARDING_STEPS.map((id) => ({
      id,
      isDone: progress[id],
    }));
  }
}
