import { GoalStatus } from '@/modules/dog/domain/enums';
import {
  Discipline,
  DisciplineMembership,
  DogPlan,
  GoalTraining,
  TrainingDetail,
} from '@/modules/dog/domain/hierarchy';
import { PlanBlock } from '@/modules/dog/domain/plan-block';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class DisciplineResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  name!: string;

  static fromDomain(d: Discipline): DisciplineResponseDto {
    const dto = new DisciplineResponseDto();
    dto.id = d.id;
    dto.name = d.name;
    return dto;
  }
}

export class HierarchyStepResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  goalId!: string;

  @ApiProperty()
  trainingId!: string;

  @ApiPropertyOptional({ nullable: true })
  parentId!: string | null;

  @ApiProperty()
  position!: number;

  @ApiProperty()
  title!: string;

  @ApiProperty()
  durationMinutes!: number;

  @ApiPropertyOptional({ nullable: true })
  instruction!: string | null;

  @ApiPropertyOptional({ nullable: true })
  criterion!: string | null;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;

  static fromDomain(step: PlanBlock): HierarchyStepResponseDto {
    const dto = new HierarchyStepResponseDto();
    dto.id = step.id;
    dto.goalId = step.goalId;
    dto.trainingId = step.trainingId;
    dto.parentId = step.parentId;
    dto.position = step.position;
    dto.title = step.title;
    dto.durationMinutes = step.durationMinutes;
    dto.instruction = step.instruction;
    dto.criterion = step.criterion;
    dto.createdAt = step.createdAt;
    dto.updatedAt = step.updatedAt;
    return dto;
  }
}

export class GoalTrainingResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  goalId!: string;

  @ApiProperty()
  title!: string;

  @ApiProperty()
  position!: number;

  @ApiProperty()
  isArchived!: boolean;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;

  static fromDomain(training: GoalTraining): GoalTrainingResponseDto {
    const dto = new GoalTrainingResponseDto();
    dto.id = training.id;
    dto.goalId = training.goalId;
    dto.title = training.title;
    dto.position = training.position;
    dto.isArchived = training.isArchived;
    dto.createdAt = training.createdAt;
    dto.updatedAt = training.updatedAt;
    return dto;
  }
}

export class GoalTrainingDetailResponseDto extends GoalTrainingResponseDto {
  @ApiProperty({ type: [HierarchyStepResponseDto] })
  steps!: HierarchyStepResponseDto[];

  static override fromDomain(
    training: TrainingDetail,
  ): GoalTrainingDetailResponseDto {
    const dto = new GoalTrainingDetailResponseDto();
    dto.id = training.id;
    dto.goalId = training.goalId;
    dto.title = training.title;
    dto.position = training.position;
    dto.isArchived = training.isArchived;
    dto.createdAt = training.createdAt;
    dto.updatedAt = training.updatedAt;
    dto.steps = training.steps.map((step) =>
      HierarchyStepResponseDto.fromDomain(step),
    );
    return dto;
  }
}

export class PlanGoalResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  dogId!: string;

  @ApiPropertyOptional({ nullable: true })
  createdById!: string | null;

  @ApiProperty()
  title!: string;

  @ApiPropertyOptional({ nullable: true })
  discipline!: string | null;

  @ApiProperty()
  disciplineId!: string;

  @ApiPropertyOptional({ nullable: true })
  deadline!: string | null;

  @ApiPropertyOptional({ nullable: true })
  criterion!: string | null;

  @ApiPropertyOptional({ nullable: true })
  principle!: string | null;

  @ApiProperty({ enum: GoalStatus })
  status!: GoalStatus;

  @ApiProperty()
  order!: number;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;

  @ApiProperty({ type: [GoalTrainingDetailResponseDto] })
  sessions!: GoalTrainingDetailResponseDto[];

  static fromDomain(
    goal: DogPlan[number]['goals'][number],
  ): PlanGoalResponseDto {
    const dto = new PlanGoalResponseDto();
    dto.id = goal.id;
    dto.dogId = goal.dogId;
    dto.createdById = goal.createdById;
    dto.title = goal.title;
    dto.discipline = goal.discipline;
    dto.disciplineId = goal.disciplineId;
    dto.deadline = goal.deadline;
    dto.criterion = goal.criterion;
    dto.principle = goal.principle;
    dto.status = goal.status;
    dto.order = goal.order;
    dto.createdAt = goal.createdAt;
    dto.updatedAt = goal.updatedAt;
    dto.sessions = goal.sessions.map((session) =>
      GoalTrainingDetailResponseDto.fromDomain(session),
    );
    return dto;
  }
}

export class DisciplineMembershipResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  dogId!: string;

  @ApiProperty()
  disciplineId!: string;

  @ApiProperty()
  isArchived!: boolean;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;

  @ApiProperty({ type: DisciplineResponseDto })
  discipline!: DisciplineResponseDto;

  static fromDomain(
    membership: DisciplineMembership,
  ): DisciplineMembershipResponseDto {
    const dto = new DisciplineMembershipResponseDto();
    dto.id = membership.id;
    dto.dogId = membership.dogId;
    dto.disciplineId = membership.disciplineId;
    dto.isArchived = membership.isArchived;
    dto.createdAt = membership.createdAt;
    dto.updatedAt = membership.updatedAt;
    dto.discipline = DisciplineResponseDto.fromDomain(membership.discipline);
    return dto;
  }
}

export class DogPlanItemResponseDto extends DisciplineMembershipResponseDto {
  @ApiProperty({ type: [PlanGoalResponseDto] })
  goals!: PlanGoalResponseDto[];

  static override fromDomain(item: DogPlan[number]): DogPlanItemResponseDto {
    const dto = new DogPlanItemResponseDto();
    dto.id = item.id;
    dto.dogId = item.dogId;
    dto.disciplineId = item.disciplineId;
    dto.isArchived = item.isArchived;
    dto.createdAt = item.createdAt;
    dto.updatedAt = item.updatedAt;
    dto.discipline = DisciplineResponseDto.fromDomain(item.discipline);
    dto.goals = item.goals.map((goal) => PlanGoalResponseDto.fromDomain(goal));
    return dto;
  }
}
