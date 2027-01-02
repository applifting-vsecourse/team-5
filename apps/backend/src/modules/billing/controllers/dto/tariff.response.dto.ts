import { TrainerTariff } from '@/modules/billing/domain/tariff';
import { ApiProperty } from '@nestjs/swagger';

export class TariffResponseDto {
  @ApiProperty({
    example: '2027-01',
    description: 'Calendar month in Europe/Prague, YYYY-MM',
  })
  month!: string;

  @ApiProperty({
    example: 10,
    description:
      'Clients the trainer worked with this month (plan, scheduling or a reply to a record)',
  })
  activeClients!: number;

  @ApiProperty({ example: 343, description: 'Amount for the month in CZK' })
  amountCzk!: number;

  @ApiProperty({ example: 3 })
  freeActiveClients!: number;

  @ApiProperty({ example: 49 })
  pricePerActiveClientCzk!: number;

  @ApiProperty({ example: 1490 })
  monthlyCapCzk!: number;

  static fromDomain(tariff: TrainerTariff): TariffResponseDto {
    return {
      month: tariff.month,
      activeClients: tariff.activeClients,
      amountCzk: tariff.amountCzk,
      freeActiveClients: tariff.freeActiveClients,
      pricePerActiveClientCzk: tariff.pricePerActiveClientCzk,
      monthlyCapCzk: tariff.monthlyCapCzk,
    };
  }
}
