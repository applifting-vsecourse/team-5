import { WeeklyTargetDto } from '@/modules/dog/controllers/dto/hierarchy.dto';
import {
  OwnerWeekMetricsResponseDto,
  TrainingMetricsResponseDto,
  WeeklyTargetResponseDto,
} from '@/modules/dog/controllers/dto/metrics.response.dto';
import { WeekQueryDto } from '@/modules/dog/controllers/dto/training.dto';
import { MetricsService } from '@/modules/dog/services/metrics.service';
import { User } from '@/shared/auth/decorators/user.decorator';
import { Identity } from '@/shared/auth/domain/identity';
import { AuthenticatedUserGuard } from '@/shared/auth/guards/authenticated-user.guard';
import {
  Body,
  Controller,
  Get,
  Param,
  Put,
  Query,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { ApiCookieAuth, ApiResponse, ApiTags } from '@nestjs/swagger';

@ApiTags('training metrics')
@ApiCookieAuth()
@Controller('dogs/:dogId')
@UseGuards(AuthenticatedUserGuard)
@UsePipes(
  new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  }),
)
export class MetricsController {
  constructor(private readonly service: MetricsService) {}

  @Get('metrics')
  @ApiResponse({ status: 200, type: TrainingMetricsResponseDto })
  async get(
    @User() user: Identity,
    @Param('dogId') dogId: string,
  ): Promise<TrainingMetricsResponseDto> {
    return TrainingMetricsResponseDto.fromDomain(
      await this.service.getMetrics(user, dogId),
    );
  }

  @Put('weekly-target')
  @ApiResponse({ status: 200, type: WeeklyTargetResponseDto })
  async setTarget(
    @User() user: Identity,
    @Param('dogId') dogId: string,
    @Body() body: WeeklyTargetDto,
  ): Promise<WeeklyTargetResponseDto> {
    return WeeklyTargetResponseDto.fromDomain(
      await this.service.setTarget(user, dogId, body.weeklyTarget),
    );
  }
}

@ApiTags('training metrics')
@ApiCookieAuth()
@Controller('overview')
@UseGuards(AuthenticatedUserGuard)
@UsePipes(
  new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  }),
)
export class OwnerMetricsController {
  constructor(private readonly service: MetricsService) {}

  @Get('owner-metrics')
  @ApiResponse({ status: 200, type: TrainingMetricsResponseDto })
  async get(@User() user: Identity): Promise<TrainingMetricsResponseDto> {
    return TrainingMetricsResponseDto.fromDomain(
      await this.service.getOwnerMetrics(user),
    );
  }

  @Get('week-metrics')
  @ApiResponse({ status: 200, type: OwnerWeekMetricsResponseDto })
  async week(
    @User() user: Identity,
    @Query() query: WeekQueryDto,
  ): Promise<OwnerWeekMetricsResponseDto> {
    return OwnerWeekMetricsResponseDto.fromDomain(
      await this.service.getOwnerWeekMetrics(user, query.from, query.to),
    );
  }
}
