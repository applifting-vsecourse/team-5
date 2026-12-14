import {
  CreateGoalTrainingDto,
  ReorderHierarchyDto,
  SetDisciplineDto,
  UpdateGoalTrainingDto,
} from '@/modules/dog/controllers/dto/hierarchy.dto';
import {
  DisciplineMembershipResponseDto,
  DisciplineResponseDto,
  DogPlanItemResponseDto,
  GoalTrainingDetailResponseDto,
  GoalTrainingResponseDto,
  HierarchyStepResponseDto,
} from '@/modules/dog/controllers/dto/hierarchy.response.dto';
import { CreatePlanBlockDto } from '@/modules/dog/controllers/dto/plan-block.dto';
import {
  ScheduleTrainingDto,
  TrainingResponseDto,
} from '@/modules/dog/controllers/dto/training.dto';
import { HierarchyService } from '@/modules/dog/services/hierarchy.service';
import { User } from '@/shared/auth/decorators/user.decorator';
import { Identity } from '@/shared/auth/domain/identity';
import { AuthenticatedUserGuard } from '@/shared/auth/guards/authenticated-user.guard';
import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Put,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { ApiCookieAuth, ApiResponse, ApiTags } from '@nestjs/swagger';

@ApiTags('training hierarchy')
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
export class HierarchyController {
  constructor(private readonly service: HierarchyService) {}

  @Get('disciplines')
  @ApiResponse({ status: 200, type: [DisciplineResponseDto] })
  async listDisciplines(): Promise<DisciplineResponseDto[]> {
    const disciplines = await this.service.listDisciplines();
    return disciplines.map((d) => DisciplineResponseDto.fromDomain(d));
  }

  @Get('dogs/:dogId/plan')
  @ApiResponse({ status: 200, type: [DogPlanItemResponseDto] })
  async getPlan(
    @User() user: Identity,
    @Param('dogId') dogId: string,
  ): Promise<DogPlanItemResponseDto[]> {
    const plan = await this.service.getPlan(user, dogId);
    return plan.map((item) => DogPlanItemResponseDto.fromDomain(item));
  }

  @Put('dogs/:dogId/disciplines')
  @ApiResponse({ status: 200, type: DisciplineMembershipResponseDto })
  async setDiscipline(
    @User() user: Identity,
    @Param('dogId') dogId: string,
    @Body() body: SetDisciplineDto,
  ): Promise<DisciplineMembershipResponseDto> {
    return DisciplineMembershipResponseDto.fromDomain(
      await this.service.setDiscipline(user, dogId, body.name, body.isArchived),
    );
  }

  @Post('goals/:goalId/sessions')
  @ApiResponse({ status: 201, type: GoalTrainingResponseDto })
  async create(
    @User() user: Identity,
    @Param('goalId') goalId: string,
    @Body() body: CreateGoalTrainingDto,
  ): Promise<GoalTrainingResponseDto> {
    return GoalTrainingResponseDto.fromDomain(
      await this.service.createTraining(user, goalId, body),
    );
  }

  @Put('goals/:goalId/sessions/order')
  @ApiResponse({ status: 200, type: [GoalTrainingResponseDto] })
  async order(
    @User() user: Identity,
    @Param('goalId') goalId: string,
    @Body() body: ReorderHierarchyDto,
  ): Promise<GoalTrainingResponseDto[]> {
    const trainings = await this.service.reorderTrainings(
      user,
      goalId,
      body.ids,
    );
    return trainings.map((training) =>
      GoalTrainingResponseDto.fromDomain(training),
    );
  }

  @Get('goal-trainings/:id')
  @ApiResponse({ status: 200, type: GoalTrainingDetailResponseDto })
  async get(
    @User() user: Identity,
    @Param('id') id: string,
  ): Promise<GoalTrainingDetailResponseDto> {
    return GoalTrainingDetailResponseDto.fromDomain(
      await this.service.getTraining(user, id),
    );
  }

  @Patch('goal-trainings/:id')
  @ApiResponse({ status: 200, type: GoalTrainingResponseDto })
  async update(
    @User() user: Identity,
    @Param('id') id: string,
    @Body() body: UpdateGoalTrainingDto,
  ): Promise<GoalTrainingResponseDto> {
    return GoalTrainingResponseDto.fromDomain(
      await this.service.updateTraining(user, id, body),
    );
  }

  @Post('goal-trainings/:id/steps')
  @ApiResponse({ status: 201, type: HierarchyStepResponseDto })
  async createStep(
    @User() user: Identity,
    @Param('id') id: string,
    @Body() body: CreatePlanBlockDto,
  ): Promise<HierarchyStepResponseDto> {
    return HierarchyStepResponseDto.fromDomain(
      await this.service.createStep(user, id, body),
    );
  }

  @Put('goal-trainings/:id/steps/order')
  @ApiResponse({ status: 200, type: [HierarchyStepResponseDto] })
  async orderSteps(
    @User() user: Identity,
    @Param('id') id: string,
    @Body() body: ReorderHierarchyDto,
  ): Promise<HierarchyStepResponseDto[]> {
    const steps = await this.service.reorderSteps(user, id, body.ids);
    return steps.map((step) => HierarchyStepResponseDto.fromDomain(step));
  }

  @Post('goal-trainings/:id/schedule')
  async schedule(
    @User() user: Identity,
    @Param('id') id: string,
    @Body() body: ScheduleTrainingDto,
  ): Promise<TrainingResponseDto> {
    return TrainingResponseDto.fromDomain(
      await this.service.schedule(user, id, body.date),
    );
  }
}
