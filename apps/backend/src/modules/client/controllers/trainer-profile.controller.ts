import {
  TrainerProfileResponseDto,
  UpdateTrainerProfileDto,
} from '@/modules/client/controllers/dto/trainer-profile.dto';
import { TrainerRoleGuard } from '@/modules/client/guards/trainer-role.guard';
import { TrainerProfileService } from '@/modules/client/services/trainer-profile.service';
import { User } from '@/shared/auth/decorators/user.decorator';
import { Identity } from '@/shared/auth/domain/identity';
import { AuthenticatedUserGuard } from '@/shared/auth/guards/authenticated-user.guard';
import {
  Body,
  Controller,
  Get,
  Param,
  Put,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';

@ApiTags('trainer-profile')
@Controller()
@UseGuards(AuthenticatedUserGuard)
@ApiCookieAuth()
@UsePipes(
  new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  }),
)
export class TrainerProfileController {
  constructor(private readonly profileService: TrainerProfileService) {}

  @Get('trainer-profile')
  @UseGuards(TrainerRoleGuard)
  @ApiOperation({ summary: "The signed-in trainer's own profile (#92)" })
  @ApiResponse({ status: 200, type: TrainerProfileResponseDto })
  @ApiResponse({ status: 401, description: 'Not signed in' })
  @ApiResponse({ status: 403, description: 'Not a trainer' })
  async getOwn(@User() user: Identity): Promise<TrainerProfileResponseDto> {
    return TrainerProfileResponseDto.fromDomain(
      await this.profileService.getOwnProfile(user),
    );
  }

  @Put('trainer-profile')
  @UseGuards(TrainerRoleGuard)
  @ApiOperation({
    summary: "Replace the signed-in trainer's profile; every field optional",
  })
  @ApiResponse({ status: 200, type: TrainerProfileResponseDto })
  @ApiResponse({ status: 400, description: 'Invalid profile data' })
  @ApiResponse({ status: 401, description: 'Not signed in' })
  @ApiResponse({ status: 403, description: 'Not a trainer' })
  async updateOwn(
    @User() user: Identity,
    @Body() body: UpdateTrainerProfileDto,
  ): Promise<TrainerProfileResponseDto> {
    return TrainerProfileResponseDto.fromDomain(
      await this.profileService.updateOwnProfile(user, body),
    );
  }

  @Get('trainers/:trainerId/profile')
  @ApiOperation({
    summary:
      'Profile of a trainer the handler is connected to or shares a dog with',
  })
  @ApiResponse({ status: 200, type: TrainerProfileResponseDto })
  @ApiResponse({ status: 401, description: 'Not signed in' })
  @ApiResponse({
    status: 404,
    description: 'Trainer not found or not connected',
  })
  async getForViewer(
    @User() user: Identity,
    @Param('trainerId') trainerId: string,
  ): Promise<TrainerProfileResponseDto> {
    return TrainerProfileResponseDto.fromDomain(
      await this.profileService.getProfileFor(user, trainerId),
    );
  }
}
