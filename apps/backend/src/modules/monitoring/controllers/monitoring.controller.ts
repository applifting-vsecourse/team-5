import { ErrorLogResponseDto } from '@/modules/monitoring/controllers/dto/error-log.response.dto';
import { ReportClientErrorDto } from '@/modules/monitoring/controllers/dto/report-client-error.dto';
import { MonitoringService } from '@/modules/monitoring/services/monitoring.service';
import { User } from '@/shared/auth/decorators/user.decorator';
import { Identity } from '@/shared/auth/domain/identity';
import { AuthenticatedUserGuard } from '@/shared/auth/guards/authenticated-user.guard';
import {
  BetterAuth,
  InjectBetterAuth,
} from '@/shared/auth/providers/better-auth.provider';
import { getSessionFromRequest } from '@/shared/auth/utils/get-session-from-request';
import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Query,
  Req,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiOperation,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Request } from 'express';

@ApiTags('monitoring')
@Controller('monitoring')
@UsePipes(
  new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  }),
)
export class MonitoringController {
  constructor(
    private readonly monitoringService: MonitoringService,
    @InjectBetterAuth private readonly betterAuth: BetterAuth,
  ) {}

  @Post('client-error')
  @Throttle({ default: { ttl: 60_000, limit: 10 } })
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({
    summary: 'Report an unhandled frontend error (public / optional auth)',
  })
  @ApiResponse({ status: 202, description: 'Error accepted for logging' })
  @ApiResponse({ status: 400, description: 'Validation failed' })
  @ApiResponse({ status: 429, description: 'Too many requests' })
  async reportClientError(
    @Body() dto: ReportClientErrorDto,
    @Req() request: Request,
  ): Promise<void> {
    let userId: string | null;
    try {
      const session = await getSessionFromRequest(request, this.betterAuth);
      userId = session?.user?.id ?? null;
    } catch {
      userId = null;
    }

    await this.monitoringService.recordClientError({
      path: dto.path,
      message: dto.message,
      stack: dto.stack,
      userId,
    });
  }

  @Get('errors')
  @UseGuards(AuthenticatedUserGuard)
  @ApiCookieAuth()
  @ApiOperation({
    summary: 'List recent error logs (admin only)',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    description: 'Maximum number of records to return (1–200, default 50)',
  })
  @ApiResponse({ status: 200, type: [ErrorLogResponseDto] })
  @ApiResponse({ status: 401, description: 'Not signed in' })
  @ApiResponse({ status: 403, description: 'Admin role required' })
  async listErrors(
    @User() user: Identity,
    @Query('limit') limit?: string,
  ): Promise<ErrorLogResponseDto[]> {
    if (user.role !== 'admin') {
      throw new ForbiddenException('Admin access required');
    }

    const parsedLimit = limit ? Number.parseInt(limit, 10) : 50;
    const errors = await this.monitoringService.getRecentErrors(parsedLimit);
    return errors.map((entry) => ErrorLogResponseDto.fromEntity(entry));
  }

  @Post('test-alert')
  @UseGuards(AuthenticatedUserGuard)
  @Throttle({ default: { ttl: 60_000, limit: 5 } })
  @HttpCode(HttpStatus.OK)
  @ApiCookieAuth()
  @ApiOperation({
    summary: 'Send a test monitoring alert email/webhook (admin only)',
  })
  @ApiResponse({ status: 200, description: 'Test alert dispatch status' })
  @ApiResponse({ status: 401, description: 'Not signed in' })
  @ApiResponse({ status: 403, description: 'Admin role required' })
  async triggerTestAlert(@User() user: Identity): Promise<{
    sent: boolean;
    emailConfigured: boolean;
    webhookConfigured: boolean;
  }> {
    if (user.role !== 'admin') {
      throw new ForbiddenException('Admin access required');
    }

    return this.monitoringService.sendTestAlert(user.id);
  }
}
