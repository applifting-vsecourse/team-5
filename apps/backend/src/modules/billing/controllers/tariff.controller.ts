import { TariffResponseDto } from '@/modules/billing/controllers/dto/tariff.response.dto';
import { TariffService } from '@/modules/billing/services/tariff.service';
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

@ApiTags('billing')
@Controller('billing')
@UseGuards(AuthenticatedUserGuard)
@ApiCookieAuth()
export class TariffController {
  constructor(private readonly tariffService: TariffService) {}

  @Get('tariff')
  @ApiOperation({
    summary:
      "The signed-in trainer's active clients and amount this month (#392)",
  })
  @ApiResponse({ status: 200, type: TariffResponseDto })
  @ApiResponse({ status: 401, description: 'Not signed in' })
  @ApiResponse({ status: 403, description: 'The user is not a trainer' })
  async getTariff(@User() user: Identity): Promise<TariffResponseDto> {
    return TariffResponseDto.fromDomain(
      await this.tariffService.getCurrentTariff(user),
    );
  }
}
