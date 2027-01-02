import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';

export class PayRequestDto {
  @ApiProperty({
    enum: ['success', 'decline'],
    description:
      'Simulated payment: the outcome the trainer chose. No money moves.',
  })
  @IsIn(['success', 'decline'])
  outcome!: 'success' | 'decline';
}
