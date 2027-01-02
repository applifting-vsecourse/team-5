import { PricingResponseDto } from '@/modules/billing/controllers/dto/pricing.response.dto';
import { tariffPricing } from '@/modules/billing/domain/tariff';
import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

// Public: the landing page and registration show the ceník before sign-in.
@ApiTags('billing')
@Controller('billing')
export class PricingController {
  @Get('pricing')
  @ApiOperation({
    summary:
      'Trainer price list with a worked example, for the public ceník (#394)',
  })
  @ApiResponse({ status: 200, type: PricingResponseDto })
  getPricing(): PricingResponseDto {
    return PricingResponseDto.fromDomain(tariffPricing());
  }
}
