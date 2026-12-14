import { TrainerRoleGuard } from '@/modules/client/guards/trainer-role.guard';
import { TrainerOverviewResponseDto } from '@/modules/dog/controllers/dto/trainer-overview.response.dto';
import { TrainerOverviewService } from '@/modules/dog/services/trainer-overview.service';
import { User } from '@/shared/auth/decorators/user.decorator';
import { Identity } from '@/shared/auth/domain/identity';
import { AuthenticatedUserGuard } from '@/shared/auth/guards/authenticated-user.guard';
import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiCookieAuth, ApiResponse, ApiTags } from '@nestjs/swagger';

@ApiTags('trainer overview')
@ApiCookieAuth()
@Controller('overview')
@UseGuards(AuthenticatedUserGuard, TrainerRoleGuard)
export class TrainerOverviewController {
  constructor(private readonly service: TrainerOverviewService) {}
  @Get('trainer')
  @ApiResponse({ status: 200, type: TrainerOverviewResponseDto })
  async get(@User() user: Identity): Promise<TrainerOverviewResponseDto> {
    return TrainerOverviewResponseDto.fromDomain(
      await this.service.overview(user),
    );
  }
}
