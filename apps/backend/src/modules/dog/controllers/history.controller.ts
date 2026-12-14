import { HistoryQueryDto } from '@/modules/dog/controllers/dto/history.dto';
import {
  AccessibleDogResponseDto,
  HistoryPageResponseDto,
} from '@/modules/dog/controllers/dto/history.response.dto';
import { HistoryService } from '@/modules/dog/services/history.service';
import { User } from '@/shared/auth/decorators/user.decorator';
import { Identity } from '@/shared/auth/domain/identity';
import { AuthenticatedUserGuard } from '@/shared/auth/guards/authenticated-user.guard';
import {
  Controller,
  Get,
  Query,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { ApiCookieAuth, ApiResponse, ApiTags } from '@nestjs/swagger';

@ApiTags('history')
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
export class HistoryController {
  constructor(private readonly service: HistoryService) {}

  @Get('history')
  @ApiResponse({ status: 200, type: HistoryPageResponseDto })
  async history(
    @User() user: Identity,
    @Query() query: HistoryQueryDto,
  ): Promise<HistoryPageResponseDto> {
    return HistoryPageResponseDto.fromDomain(
      await this.service.history(user, query),
    );
  }

  @Get('overview/dogs')
  @ApiResponse({ status: 200, type: [AccessibleDogResponseDto] })
  async dogs(@User() user: Identity): Promise<AccessibleDogResponseDto[]> {
    const dogs = await this.service.dogs(user);
    return dogs.map((dog) => AccessibleDogResponseDto.fromDomain(dog));
  }
}
