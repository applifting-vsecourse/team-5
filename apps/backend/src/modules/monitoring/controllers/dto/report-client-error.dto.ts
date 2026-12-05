import {
  MAX_MESSAGE_LENGTH,
  MAX_PATH_LENGTH,
  MAX_STACK_LENGTH,
} from '@/modules/monitoring/utils/sanitize-error';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class ReportClientErrorDto {
  @ApiProperty({
    description:
      'Sanitized route pathname where the error occurred (no query string)',
    example: '/dogs/today',
    maxLength: MAX_PATH_LENGTH,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(MAX_PATH_LENGTH)
  path!: string;

  @ApiProperty({
    description: 'Error message',
    example: 'TypeError: Cannot read properties of undefined',
    maxLength: MAX_MESSAGE_LENGTH,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(MAX_MESSAGE_LENGTH)
  message!: string;

  @ApiPropertyOptional({
    description: 'Optional truncated stack trace',
    maxLength: MAX_STACK_LENGTH,
  })
  @IsOptional()
  @IsString()
  @MaxLength(MAX_STACK_LENGTH)
  stack?: string;
}
