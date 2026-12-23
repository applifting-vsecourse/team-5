import {
  ConversationDetailResponseDto,
  ConversationUpdateResponseDto,
  TrainingMessageResponseDto,
} from '@/modules/dog/controllers/dto/conversation.response.dto';
import { ConversationService } from '@/modules/dog/services/conversation.service';
import { User } from '@/shared/auth/decorators/user.decorator';
import { Identity } from '@/shared/auth/domain/identity';
import { AuthenticatedUserGuard } from '@/shared/auth/guards/authenticated-user.guard';
import { Trim } from '@/shared/validation/trim';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiOperation,
  ApiProperty,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class ReplyDto {
  @ApiProperty({ maxLength: 2000 })
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  text!: string;
}

@ApiTags('training conversations')
@ApiCookieAuth()
@Controller()
@UseGuards(AuthenticatedUserGuard)
@UsePipes(
  new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  }),
)
export class ConversationController {
  constructor(private readonly service: ConversationService) {}

  @Get('updates')
  @ApiResponse({ status: 200, type: [ConversationUpdateResponseDto] })
  async updates(
    @User() user: Identity,
  ): Promise<ConversationUpdateResponseDto[]> {
    const items = await this.service.updates(user);
    return items.map((item) => ConversationUpdateResponseDto.fromDomain(item));
  }

  @Get('activities/:id')
  @ApiResponse({ status: 200, type: ConversationDetailResponseDto })
  async detail(
    @User() user: Identity,
    @Param('id') id: string,
  ): Promise<ConversationDetailResponseDto> {
    return ConversationDetailResponseDto.fromDomain(
      await this.service.detail(user, id),
    );
  }

  @Post('activities/:id/handled')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Take a client record out of the trainer queue (Vyřízeno, #83)',
  })
  @ApiResponse({ status: 204 })
  @ApiResponse({ status: 403, description: 'The dog owner has no queue' })
  @ApiResponse({ status: 404, description: 'Record not found' })
  async markHandled(
    @User() user: Identity,
    @Param('id') id: string,
  ): Promise<void> {
    await this.service.markHandled(user, id);
  }

  @Post('activities/:id/messages')
  @ApiResponse({ status: 201, type: TrainingMessageResponseDto })
  async reply(
    @User() user: Identity,
    @Param('id') id: string,
    @Body() body: ReplyDto,
  ): Promise<TrainingMessageResponseDto> {
    return TrainingMessageResponseDto.fromDomain(
      await this.service.reply(user, id, body.text),
    );
  }
}
