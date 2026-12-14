import {
  MetricWeek,
  TrainingMetrics,
  WeeklyPlanSummary,
} from '@/modules/dog/domain/training-metrics';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class MetricWeekResponseDto {
  @ApiProperty()
  from!: string;

  @ApiProperty()
  to!: string;

  @ApiProperty()
  completedSessions!: number;

  @ApiProperty()
  trainedDays!: number;

  @ApiProperty()
  ratedSessions!: number;

  @ApiPropertyOptional({ nullable: true })
  successRate!: number | null;

  static fromDomain(week: MetricWeek): MetricWeekResponseDto {
    const dto = new MetricWeekResponseDto();
    dto.from = week.from;
    dto.to = week.to;
    dto.completedSessions = week.completedSessions;
    dto.trainedDays = week.trainedDays;
    dto.ratedSessions = week.ratedSessions;
    dto.successRate = week.successRate;
    return dto;
  }
}

export class TrainingMetricsResponseDto {
  @ApiProperty()
  completedSessions!: number;

  @ApiProperty()
  timeZone!: string;

  @ApiProperty()
  asOf!: string;

  @ApiProperty()
  weeklyTarget!: number;

  @ApiProperty()
  weeklyTrainedDays!: number;

  @ApiProperty()
  weeklyTargetReached!: boolean;

  @ApiProperty()
  streak!: number;

  @ApiPropertyOptional()
  longestStreak?: number;

  @ApiPropertyOptional({ type: [String] })
  trainedDates?: string[];

  @ApiPropertyOptional({ nullable: true })
  successRate!: number | null;

  @ApiProperty()
  ratedSessions!: number;

  @ApiPropertyOptional({ nullable: true })
  weeklyChange!: number | null;

  @ApiProperty({ type: [MetricWeekResponseDto] })
  weeks!: MetricWeekResponseDto[];

  @ApiProperty()
  weeklyPlannedSessions!: number;

  @ApiProperty()
  weeklyCompletedSessions!: number;

  @ApiProperty()
  weeklySkippedSessions!: number;

  static fromDomain(
    metrics: TrainingMetrics & WeeklyPlanSummary,
  ): TrainingMetricsResponseDto {
    const dto = new TrainingMetricsResponseDto();
    dto.completedSessions = metrics.completedSessions;
    dto.timeZone = metrics.timeZone;
    dto.asOf = metrics.asOf;
    dto.weeklyTarget = metrics.weeklyTarget;
    dto.weeklyTrainedDays = metrics.weeklyTrainedDays;
    dto.weeklyTargetReached = metrics.weeklyTargetReached;
    dto.streak = metrics.streak;
    if (metrics.longestStreak !== undefined) {
      dto.longestStreak = metrics.longestStreak;
    }
    if (metrics.trainedDates !== undefined) {
      dto.trainedDates = metrics.trainedDates;
    }
    dto.successRate = metrics.successRate;
    dto.ratedSessions = metrics.ratedSessions;
    dto.weeklyChange = metrics.weeklyChange;
    dto.weeks = metrics.weeks.map((week) =>
      MetricWeekResponseDto.fromDomain(week),
    );
    dto.weeklyPlannedSessions = metrics.weeklyPlannedSessions;
    dto.weeklyCompletedSessions = metrics.weeklyCompletedSessions;
    dto.weeklySkippedSessions = metrics.weeklySkippedSessions;
    return dto;
  }
}

export class OwnerWeekMetricsResponseDto {
  @ApiProperty()
  weeklyTarget!: number;

  @ApiProperty()
  weeklyTrainedDays!: number;

  @ApiProperty()
  weeklyPlannedSessions!: number;

  @ApiProperty()
  weeklyCompletedSessions!: number;

  @ApiProperty()
  weeklySkippedSessions!: number;

  static fromDomain(
    metrics: {
      weeklyTarget: number;
      weeklyTrainedDays: number;
    } & WeeklyPlanSummary,
  ): OwnerWeekMetricsResponseDto {
    const dto = new OwnerWeekMetricsResponseDto();
    dto.weeklyTarget = metrics.weeklyTarget;
    dto.weeklyTrainedDays = metrics.weeklyTrainedDays;
    dto.weeklyPlannedSessions = metrics.weeklyPlannedSessions;
    dto.weeklyCompletedSessions = metrics.weeklyCompletedSessions;
    dto.weeklySkippedSessions = metrics.weeklySkippedSessions;
    return dto;
  }
}

export class WeeklyTargetResponseDto {
  @ApiProperty()
  weeklyTarget!: number;

  static fromDomain(result: { weeklyTarget: number }): WeeklyTargetResponseDto {
    const dto = new WeeklyTargetResponseDto();
    dto.weeklyTarget = result.weeklyTarget;
    return dto;
  }
}
