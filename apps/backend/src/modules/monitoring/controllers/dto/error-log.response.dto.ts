import { ErrorLog, ErrorSource } from '@/modules/monitoring/domain/error-log';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ErrorLogResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty({ enum: ErrorSource })
  source!: ErrorSource;

  @ApiProperty()
  fingerprint!: string;

  @ApiPropertyOptional({ nullable: true })
  statusCode!: number | null;

  @ApiPropertyOptional({ nullable: true })
  method!: string | null;

  @ApiProperty()
  path!: string;

  @ApiProperty()
  message!: string;

  @ApiPropertyOptional({ nullable: true })
  stack!: string | null;

  @ApiPropertyOptional({ nullable: true })
  userId!: string | null;

  @ApiProperty()
  createdAt!: string;

  static fromEntity(entity: ErrorLog): ErrorLogResponseDto {
    const dto = new ErrorLogResponseDto();
    dto.id = entity.id;
    dto.source = entity.source;
    dto.fingerprint = entity.fingerprint;
    dto.statusCode = entity.statusCode;
    dto.method = entity.method;
    dto.path = entity.path;
    dto.message = entity.message;
    dto.stack = entity.stack;
    dto.userId = entity.userId;
    dto.createdAt = entity.createdAt.toISOString();
    return dto;
  }
}
