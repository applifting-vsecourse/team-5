import { TrainerIntroResponseDto } from '@/modules/client/controllers/dto/trainer-profile.dto';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class VerifyInvitationResponseDto {
  @ApiProperty()
  valid!: boolean;

  @ApiProperty()
  code!: string;

  @ApiProperty()
  trainerName!: string;

  @ApiProperty({
    type: TrainerIntroResponseDto,
    description:
      "Trainer's optional introduction (#92) without the contact; empty fields when unset",
  })
  trainerProfile!: TrainerIntroResponseDto;

  @ApiProperty({ type: String, format: 'date-time' })
  expiresAt!: Date;

  @ApiPropertyOptional({ type: String, nullable: true })
  email?: string | null;

  @ApiProperty({
    description: 'Whether an account with this email already exists',
  })
  isExistingUser!: boolean;
}
