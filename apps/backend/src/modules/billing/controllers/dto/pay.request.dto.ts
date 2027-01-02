import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsInt, Matches, Min } from 'class-validator';

// The outcome the trainer chose, plus the statement they confirmed. The
// server pays only if the statement is still the same (review of #397): a
// month that rolled over, or an amount that changed, is a 409.
export class PayRequestDto {
  @ApiProperty({
    enum: ['success', 'decline'],
    description:
      'Simulated payment: the outcome the trainer chose. No money moves.',
  })
  @IsIn(['success', 'decline'])
  outcome!: 'success' | 'decline';

  @ApiProperty({
    example: '2026-12',
    description: 'The month of the statement the trainer confirmed, YYYY-MM',
  })
  @Matches(/^\d{4}-(0[1-9]|1[0-2])$/)
  month!: string;

  @ApiProperty({ description: 'The amount the trainer confirmed, in CZK' })
  @IsInt()
  @Min(0)
  amountCzk!: number;

  @ApiProperty({ description: 'The active clients the trainer confirmed' })
  @IsInt()
  @Min(0)
  activeClients!: number;
}
