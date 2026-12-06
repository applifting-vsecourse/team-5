import { OnboardingResponseDto } from '@/modules/onboarding/controllers/dto/onboarding.response.dto';
import { OnboardingService } from '@/modules/onboarding/services/onboarding.service';
import { User } from '@/shared/auth/decorators/user.decorator';
import { Identity } from '@/shared/auth/domain/identity';
import { AuthenticatedUserGuard } from '@/shared/auth/guards/authenticated-user.guard';
import { Controller, Get, UseGuards } from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';

@ApiTags('onboarding')
@Controller('onboarding')
@UseGuards(AuthenticatedUserGuard)
@ApiCookieAuth()
export class OnboardingController {
  constructor(private readonly onboardingService: OnboardingService) {}

  @Get()
  @ApiOperation({
    summary:
      'Progress of the "Začínáme" checklist for the signed-in user (#239)',
  })
  @ApiResponse({ status: 200, type: OnboardingResponseDto })
  async getProgress(@User() user: Identity): Promise<OnboardingResponseDto> {
    return OnboardingResponseDto.fromDomain(
      await this.onboardingService.getSteps(user),
    );
  }
}
