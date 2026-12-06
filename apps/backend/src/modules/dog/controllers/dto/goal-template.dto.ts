import { GoalTemplateContent } from '@/modules/dog/domain/goal-template-content';
import {
  GoalTemplateRecord,
  GoalTemplateSummary,
} from '@/modules/dog/repositories/goal-template.repository';
import { Trim } from '@/shared/validation/trim';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

const TITLE_MAX_LENGTH = 100;
const DISCIPLINE_MAX_LENGTH = 60;

export class ListGoalTemplatesQueryDto {
  @ApiPropertyOptional({ maxLength: DISCIPLINE_MAX_LENGTH })
  @IsOptional()
  @IsString()
  @MaxLength(DISCIPLINE_MAX_LENGTH)
  discipline?: string;
}

export class SaveGoalTemplateDto {
  @ApiProperty({ maxLength: TITLE_MAX_LENGTH })
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(TITLE_MAX_LENGTH)
  title!: string;

  @ApiPropertyOptional({
    description: 'Replace this template instead of creating one',
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  replaceTemplateId?: string;
}

export class ApplyGoalTemplateDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  templateId!: string;
}

class TemplateSubStepDto {
  @ApiPropertyOptional({ maxLength: 80 })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  id?: string;

  @ApiProperty({ maxLength: 100 })
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  title!: string;

  @ApiProperty({ minimum: 0, maximum: 480 })
  @IsInt()
  @Min(0)
  @Max(480)
  durationMinutes!: number;

  @ApiPropertyOptional({ maxLength: 2000, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  instruction?: string | null;

  @ApiPropertyOptional({ maxLength: 1000, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  criterion?: string | null;
}

class TemplateStepDto extends TemplateSubStepDto {
  @ApiPropertyOptional({ type: [TemplateSubStepDto] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => TemplateSubStepDto)
  subSteps?: TemplateSubStepDto[];
}

class TemplateTrainingDto {
  @ApiPropertyOptional({ maxLength: 80 })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  id?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isArchived?: boolean;

  @ApiProperty({ maxLength: 100 })
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  title!: string;

  @ApiProperty({ type: [TemplateStepDto] })
  @IsArray()
  @ArrayMaxSize(80)
  @ValidateNested({ each: true })
  @Type(() => TemplateStepDto)
  steps!: TemplateStepDto[];
}

export class UpdateGoalTemplateDto {
  @ApiProperty({ maxLength: 100 })
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  title!: string;

  @ApiProperty({ maxLength: 60 })
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(60)
  discipline!: string;

  @ApiPropertyOptional({ maxLength: 2000 })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  principle?: string;

  @ApiPropertyOptional({ maxLength: 1000 })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  criterion?: string;

  @ApiProperty({ type: [TemplateTrainingDto] })
  @IsArray()
  @ArrayMaxSize(40)
  @ValidateNested({ each: true })
  @Type(() => TemplateTrainingDto)
  trainings!: TemplateTrainingDto[];
}

export class GoalTemplateResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  title!: string;

  @ApiProperty()
  discipline!: string;

  @ApiProperty()
  trainingCount!: number;

  @ApiProperty()
  stepCount!: number;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt!: Date;

  static fromDomain(
    template: GoalTemplateSummary | GoalTemplateRecord,
  ): GoalTemplateResponseDto {
    return {
      id: template.id,
      title: template.title,
      discipline: template.discipline,
      trainingCount: template.trainingCount,
      stepCount: template.stepCount,
      updatedAt: template.updatedAt,
    };
  }
}

export class GoalTemplateDetailDto extends GoalTemplateResponseDto {
  @ApiProperty()
  content!: GoalTemplateContent;

  static fromRecord(template: GoalTemplateRecord): GoalTemplateDetailDto {
    return {
      ...GoalTemplateResponseDto.fromDomain(template),
      content: template.content,
    };
  }
}
