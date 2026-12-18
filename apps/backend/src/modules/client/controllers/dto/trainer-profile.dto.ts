import {
  TRAINER_PROFILE_LIMITS,
  TrainerProfile,
} from '@/modules/client/domain/trainer-profile';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsOptional,
  IsString,
  MaxLength,
  ValidateIf,
} from 'class-validator';

const trimmed = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class UpdateTrainerProfileDto {
  @ApiProperty({
    type: [String],
    description: 'Disciplines the trainer focuses on; may be empty',
    example: ['Poslušnost', 'Nosework'],
    maxItems: TRAINER_PROFILE_LIMITS.disciplines,
  })
  @Transform(({ value }: { value: unknown }) =>
    Array.isArray(value)
      ? value.map((item: unknown) =>
          typeof item === 'string' ? item.trim() : item,
        )
      : value,
  )
  @IsArray()
  @ArrayMaxSize(TRAINER_PROFILE_LIMITS.disciplines)
  @IsString({ each: true })
  @MaxLength(TRAINER_PROFILE_LIMITS.disciplineLength, { each: true })
  disciplines!: string[];

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    maxLength: TRAINER_PROFILE_LIMITS.bio,
    description: 'Short introduction; blank clears it',
  })
  @IsOptional()
  @Transform(trimmed)
  @ValidateIf((_, value) => value !== null)
  @IsString()
  @MaxLength(TRAINER_PROFILE_LIMITS.bio)
  bio?: string | null;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    maxLength: TRAINER_PROFILE_LIMITS.contact,
    description: 'Free-form contact such as phone, e-mail or web; blank clears it',
  })
  @IsOptional()
  @Transform(trimmed)
  @ValidateIf((_, value) => value !== null)
  @IsString()
  @MaxLength(TRAINER_PROFILE_LIMITS.contact)
  contact?: string | null;
}

export class TrainerProfileResponseDto {
  @ApiProperty({ type: [String] })
  disciplines!: string[];

  @ApiProperty({ type: String, nullable: true })
  bio!: string | null;

  @ApiProperty({ type: String, nullable: true })
  contact!: string | null;

  static fromDomain(profile: TrainerProfile): TrainerProfileResponseDto {
    return {
      disciplines: profile.disciplines,
      bio: profile.bio,
      contact: profile.contact,
    };
  }
}
