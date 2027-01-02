import { MonthStatement } from '@/modules/billing/domain/statement';
import { PaymentResult } from '@/modules/billing/services/payment.service';
import { ApiProperty } from '@nestjs/swagger';

export class StatementResponseDto {
  @ApiProperty({
    example: '2026-12',
    description: 'The last finished month in Europe/Prague, YYYY-MM',
  })
  month!: string;

  @ApiProperty({
    example: 9,
    description: 'Active clients in the month; once paid, the paid count',
  })
  activeClients!: number;

  @ApiProperty({
    example: 294,
    description: 'Amount for the month in CZK; once paid, the paid amount',
  })
  amountCzk!: number;

  @ApiProperty({ enum: ['PAID', 'DUE', 'NOTHING_DUE'] })
  status!: MonthStatement['status'];

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  paidAt!: string | null;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    description: 'The latest declined attempt while the month is unpaid',
  })
  lastDeclinedAt!: string | null;

  static fromDomain(statement: MonthStatement): StatementResponseDto {
    return {
      month: statement.month,
      activeClients: statement.activeClients,
      amountCzk: statement.amountCzk,
      status: statement.status,
      paidAt: statement.paidAt?.toISOString() ?? null,
      lastDeclinedAt: statement.lastDeclinedAt?.toISOString() ?? null,
    };
  }
}

export class PaymentResponseDto {
  @ApiProperty({
    enum: ['SUCCEEDED', 'DECLINED'],
    description: 'Outcome of this attempt',
  })
  status!: PaymentResult['status'];

  @ApiProperty({ type: StatementResponseDto })
  statement!: StatementResponseDto;

  @ApiProperty({
    description:
      'Whether the confirmation email was handed to the mail provider',
  })
  emailSent!: boolean;

  static fromDomain(result: PaymentResult): PaymentResponseDto {
    return {
      status: result.status,
      statement: StatementResponseDto.fromDomain(result.statement),
      emailSent: result.emailSent,
    };
  }
}
