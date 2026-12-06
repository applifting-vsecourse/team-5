import {
  GoalTemplateRecord,
  GoalTemplateSummary,
} from '@/modules/dog/repositories/goal-template.repository';
import { Trim } from '@/shared/validation/trim';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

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
