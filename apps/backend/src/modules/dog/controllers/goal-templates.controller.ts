import {
  ApplyGoalTemplateDto,
  GoalTemplateDetailDto,
  GoalTemplateResponseDto,
  ListGoalTemplatesQueryDto,
  SaveGoalTemplateDto,
  UpdateGoalTemplateDto,
} from '@/modules/dog/controllers/dto/goal-template.dto';
import { GoalResponseDto } from '@/modules/dog/controllers/dto/goal.dto';
import { GoalTemplatesService } from '@/modules/dog/services/goal-templates.service';
import { User } from '@/shared/auth/decorators/user.decorator';
import { Identity } from '@/shared/auth/domain/identity';
import { AuthenticatedUserGuard } from '@/shared/auth/guards/authenticated-user.guard';
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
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

@ApiTags('goal-templates')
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
export class GoalTemplatesController {
  constructor(private readonly goalTemplates: GoalTemplatesService) {}

  @Get('goal-templates')
  @ApiOperation({ summary: "List the signed-in trainer's goal templates" })
  @ApiResponse({ status: 200, type: [GoalTemplateResponseDto] })
  @ApiResponse({ status: 403, description: 'Not a trainer' })
  async listOwn(
    @User() user: Identity,
    @Query() query: ListGoalTemplatesQueryDto,
  ): Promise<GoalTemplateResponseDto[]> {
    const templates = await this.goalTemplates.listOwn(user, query.discipline);
    return templates.map((template) =>
      GoalTemplateResponseDto.fromDomain(template),
    );
  }

  @Get('dogs/:dogId/goal-templates')
  @ApiOperation({
    summary: "List the trainer's templates for the dog's active disciplines",
  })
  @ApiResponse({ status: 200, type: [GoalTemplateResponseDto] })
  @ApiResponse({ status: 403, description: 'Not a trainer' })
  @ApiResponse({ status: 404, description: 'Dog not found' })
  async listForDog(
    @User() user: Identity,
    @Param('dogId') dogId: string,
  ): Promise<GoalTemplateResponseDto[]> {
    const templates = await this.goalTemplates.listForDog(user, dogId);
    return templates.map((template) =>
      GoalTemplateResponseDto.fromDomain(template),
    );
  }

  @Get('goal-templates/:templateId')
  @ApiOperation({ summary: 'Read one of the signed-in trainer’s templates' })
  @ApiResponse({ status: 200, type: GoalTemplateDetailDto })
  @ApiResponse({ status: 403, description: 'Not a trainer' })
  @ApiResponse({ status: 404, description: 'Template not found' })
  async getOne(
    @User() user: Identity,
    @Param('templateId') templateId: string,
  ): Promise<GoalTemplateDetailDto> {
    const template = await this.goalTemplates.getOwn(user, templateId);
    return GoalTemplateDetailDto.fromRecord(template);
  }

  @Patch('goal-templates/:templateId')
  @ApiOperation({ summary: 'Replace a template’s whole content' })
  @ApiResponse({ status: 200, type: GoalTemplateDetailDto })
  @ApiResponse({ status: 400, description: 'Invalid template content' })
  @ApiResponse({ status: 403, description: 'Not a trainer' })
  @ApiResponse({ status: 404, description: 'Template not found' })
  @ApiResponse({ status: 409, description: 'Template title already exists' })
  async update(
    @User() user: Identity,
    @Param('templateId') templateId: string,
    @Body() body: UpdateGoalTemplateDto,
  ): Promise<GoalTemplateDetailDto> {
    const template = await this.goalTemplates.update(user, templateId, body);
    return GoalTemplateDetailDto.fromRecord(template);
  }

  @Delete('goal-templates/:templateId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a template; copied goals stay' })
  @ApiResponse({ status: 204 })
  @ApiResponse({ status: 403, description: 'Not a trainer' })
  @ApiResponse({ status: 404, description: 'Template not found' })
  async remove(
    @User() user: Identity,
    @Param('templateId') templateId: string,
  ): Promise<void> {
    await this.goalTemplates.remove(user, templateId);
  }

  @Post('goals/:goalId/template')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Save a goal as a trainer template, or replace one',
  })
  @ApiResponse({ status: 201, type: GoalTemplateResponseDto })
  @ApiResponse({ status: 400, description: 'Goal has no discipline' })
  @ApiResponse({ status: 403, description: 'Not a trainer' })
  @ApiResponse({ status: 404, description: 'Goal or template not found' })
  @ApiResponse({ status: 409, description: 'Template title already exists' })
  async save(
    @User() user: Identity,
    @Param('goalId') goalId: string,
    @Body() body: SaveGoalTemplateDto,
  ): Promise<GoalTemplateResponseDto> {
    const template = await this.goalTemplates.saveFromGoal(
      user,
      goalId,
      body.title,
      body.replaceTemplateId,
    );
    return GoalTemplateResponseDto.fromDomain(template);
  }

  @Post('dogs/:dogId/goals/from-template')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a goal by copying a trainer template' })
  @ApiResponse({ status: 201, type: GoalResponseDto })
  @ApiResponse({
    status: 400,
    description: 'Discipline does not match the dog',
  })
  @ApiResponse({ status: 403, description: 'Not a trainer' })
  @ApiResponse({ status: 404, description: 'Dog or template not found' })
  async apply(
    @User() user: Identity,
    @Param('dogId') dogId: string,
    @Body() body: ApplyGoalTemplateDto,
  ): Promise<GoalResponseDto> {
    const goal = await this.goalTemplates.apply(user, dogId, body.templateId);
    return GoalResponseDto.fromDomain(goal);
  }
}
