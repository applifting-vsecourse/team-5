import {
  HANDLER_ONBOARDING_STEPS,
  OnboardingStep,
  OnboardingStepId,
  TRAINER_ONBOARDING_STEPS,
} from '@/modules/onboarding/domain/onboarding-step';
import { ApiProperty } from '@nestjs/swagger';

export class OnboardingStepDto {
  @ApiProperty({
    enum: [...HANDLER_ONBOARDING_STEPS, ...TRAINER_ONBOARDING_STEPS],
  })
  id!: OnboardingStepId;

  @ApiProperty()
  isDone!: boolean;
}

export class OnboardingResponseDto {
  @ApiProperty({
    type: [OnboardingStepDto],
    description: 'Checklist steps for the user’s role, in display order',
  })
  steps!: OnboardingStepDto[];

  static fromDomain(steps: OnboardingStep[]): OnboardingResponseDto {
    return { steps: steps.map(({ id, isDone }) => ({ id, isDone })) };
  }
}
