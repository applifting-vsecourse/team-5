import { PayRequestDto } from '@/modules/billing/controllers/dto/pay.request.dto';
import {
  PaymentResponseDto,
  StatementResponseDto,
} from '@/modules/billing/controllers/dto/statement.response.dto';
import { PaymentService } from '@/modules/billing/services/payment.service';
import { User } from '@/shared/auth/decorators/user.decorator';
import { Identity } from '@/shared/auth/domain/identity';
import { AuthenticatedUserGuard } from '@/shared/auth/guards/authenticated-user.guard';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';

@ApiTags('billing')
@Controller('billing')
@UseGuards(AuthenticatedUserGuard)
@ApiCookieAuth()
@UsePipes(
  new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  }),
)
export class PaymentController {
  constructor(private readonly paymentService: PaymentService) {}

  @Get('statement')
  @ApiOperation({
    summary: 'The last finished month: amount and whether it is paid (#393)',
  })
  @ApiResponse({ status: 200, type: StatementResponseDto })
  @ApiResponse({ status: 401, description: 'Not signed in' })
  @ApiResponse({ status: 403, description: 'The user is not a trainer' })
  async getStatement(@User() user: Identity): Promise<StatementResponseDto> {
    return StatementResponseDto.fromDomain(
      await this.paymentService.getPreviousMonthStatement(user),
    );
  }

  @Post('payments')
  @HttpCode(200)
  // Every declined attempt stores a row and sends an email: cap the attempts
  // so the endpoint cannot be used to burn the mail quota.
  @Throttle({ default: { ttl: 60_000, limit: 5 } })
  @ApiOperation({
    summary:
      'Simulated payment of the last finished month; every attempt is stored and emailed (#393)',
  })
  @ApiResponse({ status: 200, type: PaymentResponseDto })
  @ApiResponse({
    status: 400,
    description: 'Unknown outcome or a malformed statement',
  })
  @ApiResponse({ status: 401, description: 'Not signed in' })
  @ApiResponse({ status: 403, description: 'The user is not a trainer' })
  @ApiResponse({ status: 429, description: 'Too many payment attempts' })
  @ApiResponse({
    status: 409,
    description:
      'The month is already paid, costs nothing, or the confirmed statement is out of date',
  })
  async pay(
    @User() user: Identity,
    @Body() body: PayRequestDto,
  ): Promise<PaymentResponseDto> {
    return PaymentResponseDto.fromDomain(
      await this.paymentService.payPreviousMonth(user, body),
    );
  }
}
