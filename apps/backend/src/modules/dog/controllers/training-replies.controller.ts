import {
  AcknowledgeRepliesResponseDto,
  TrainingReplyResponseDto,
} from '@/modules/dog/controllers/dto/training-reply.response.dto';
import { TrainingRepliesService } from '@/modules/dog/services/training-replies.service';
import { User } from '@/shared/auth/decorators/user.decorator';
import { Identity } from '@/shared/auth/domain/identity';
import { AuthenticatedUserGuard } from '@/shared/auth/guards/authenticated-user.guard';
import {
  Body,
  Controller,
  Get,
  Post,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiProperty,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { ArrayMaxSize, IsArray, IsString } from 'class-validator';

class ReadRepliesDto {
  @ApiProperty({ type: [String], maxItems: 500 })
  @IsArray()
  @ArrayMaxSize(500)
  @IsString({ each: true })
  ids!: string[];
}

@ApiTags('training replies')
@ApiCookieAuth()
@Controller('training-replies')
@UseGuards(AuthenticatedUserGuard)
@UsePipes(
  new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  }),
)
export class TrainingRepliesController {
  constructor(private readonly replies: TrainingRepliesService) {}
  @Get()
  @ApiResponse({ status: 200, type: [TrainingReplyResponseDto] })
  async unread(@User() user: Identity): Promise<TrainingReplyResponseDto[]> {
    const items = await this.replies.unread(user);
    return items.map((item) => TrainingReplyResponseDto.fromDomain(item));
  }

  @Post('read')
  @ApiResponse({ status: 201, type: AcknowledgeRepliesResponseDto })
  async read(
    @User() user: Identity,
    @Body() body: ReadRepliesDto,
  ): Promise<AcknowledgeRepliesResponseDto> {
    return AcknowledgeRepliesResponseDto.fromDomain(
      await this.replies.acknowledge(user, body.ids),
    );
  }
}
