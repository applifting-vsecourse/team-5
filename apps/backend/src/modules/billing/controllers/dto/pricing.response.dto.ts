import { TariffPricing } from '@/modules/billing/domain/tariff';
import { ApiProperty } from '@nestjs/swagger';

export class PricingExampleDto {
  @ApiProperty({ example: 10 })
  activeClients!: number;

  @ApiProperty({ example: 343 })
  amountCzk!: number;
}

export class PricingResponseDto {
  @ApiProperty({
    example: 3,
    description: 'Active clients a trainer has for free each month',
  })
  freeActiveClients!: number;

  @ApiProperty({ example: 49, description: 'CZK per further active client' })
  pricePerActiveClientCzk!: number;

  @ApiProperty({ example: 1490, description: 'Most a trainer pays a month' })
  monthlyCapCzk!: number;

  @ApiProperty({
    type: PricingExampleDto,
    description: 'What a trainer with this many active clients pays a month',
  })
  example!: PricingExampleDto;

  static fromDomain(pricing: TariffPricing): PricingResponseDto {
    return {
      freeActiveClients: pricing.freeActiveClients,
      pricePerActiveClientCzk: pricing.pricePerActiveClientCzk,
      monthlyCapCzk: pricing.monthlyCapCzk,
      example: {
        activeClients: pricing.example.activeClients,
        amountCzk: pricing.example.amountCzk,
      },
    };
  }
}
