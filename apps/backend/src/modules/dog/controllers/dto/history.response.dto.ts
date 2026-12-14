import { TrainingMessageResponseDto } from '@/modules/dog/controllers/dto/conversation.response.dto';
import { WorkoutStatus } from '@/modules/dog/domain/enums';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class AccessibleDogResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty()
  color!: number;

  @ApiProperty()
  ownerId!: string;

  static fromDomain(dog: {
    id: string;
    name: string;
    color: number;
    ownerId: string;
  }): AccessibleDogResponseDto {
    const dto = new AccessibleDogResponseDto();
    dto.id = dog.id;
    dto.name = dog.name;
    dto.color = dog.color;
    dto.ownerId = dog.ownerId;
    return dto;
  }
}

export class HistoryDogSummaryDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty()
  color!: number;
}

export class HistoryItemResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty({ type: HistoryDogSummaryDto })
  dog!: HistoryDogSummaryDto;

  @ApiPropertyOptional({ nullable: true })
  goalId!: string | null;

  @ApiPropertyOptional({ nullable: true })
  trainingId!: string | null;

  @ApiProperty()
  canScheduleAgain!: boolean;

  @ApiProperty()
  title!: string;

  @ApiProperty({ enum: WorkoutStatus })
  status!: WorkoutStatus;

  @ApiProperty()
  completedAt!: Date;

  @ApiPropertyOptional({ nullable: true })
  successRate!: number | null;

  @ApiPropertyOptional({ nullable: true })
  note!: string | null;

  @ApiPropertyOptional({ nullable: true })
  videoUrl!: string | null;

  @ApiProperty({ type: [String] })
  mistakeDetails!: string[];

  @ApiPropertyOptional({ nullable: true })
  plannedDurationMinutes!: number | null;

  @ApiProperty()
  messageCount!: number;

  @ApiPropertyOptional({ type: TrainingMessageResponseDto, nullable: true })
  lastMessage!: TrainingMessageResponseDto | null;

  static fromDomain(item: {
    id: string;
    dog: { id: string; name: string; color: number };
    goalId: string | null;
    trainingId: string | null;
    canScheduleAgain: boolean;
    title: string;
    status: WorkoutStatus;
    completedAt: Date;
    successRate: number | null;
    note: string | null;
    videoUrl: string | null;
    mistakeDetails: string[];
    plannedDurationMinutes: number | null;
    messageCount: number;
    lastMessage: {
      id: string;
      workoutLogId: string;
      text: string;
      createdAt: Date;
      author: { id: string | null; name: string };
    } | null;
  }): HistoryItemResponseDto {
    const dto = new HistoryItemResponseDto();
    dto.id = item.id;
    dto.dog = {
      id: item.dog.id,
      name: item.dog.name,
      color: item.dog.color,
    };
    dto.goalId = item.goalId;
    dto.trainingId = item.trainingId;
    dto.canScheduleAgain = item.canScheduleAgain;
    dto.title = item.title;
    dto.status = item.status;
    dto.completedAt = item.completedAt;
    dto.successRate = item.successRate;
    dto.note = item.note;
    dto.videoUrl = item.videoUrl;
    dto.mistakeDetails = item.mistakeDetails;
    dto.plannedDurationMinutes = item.plannedDurationMinutes;
    dto.messageCount = item.messageCount;
    dto.lastMessage = item.lastMessage
      ? TrainingMessageResponseDto.fromDomain(item.lastMessage)
      : null;
    return dto;
  }
}

export class HistorySummaryResponseDto {
  @ApiProperty()
  month!: string;

  @ApiProperty()
  completedSessions!: number;

  @ApiProperty()
  trainedDays!: number;

  @ApiPropertyOptional({ nullable: true })
  successRate!: number | null;

  @ApiPropertyOptional({ nullable: true })
  plannedDurationMinutes!: number | null;

  @ApiProperty()
  knownDurationSessions!: number;
}

export class HistoryPageResponseDto {
  @ApiProperty({ type: [HistoryItemResponseDto] })
  items!: HistoryItemResponseDto[];

  @ApiProperty()
  total!: number;

  @ApiProperty()
  page!: number;

  @ApiProperty()
  pageSize!: number;

  @ApiPropertyOptional({ nullable: true })
  firstRecordedAt!: Date | null;

  @ApiProperty({ type: HistorySummaryResponseDto })
  summary!: HistorySummaryResponseDto;

  static fromDomain(page: {
    items: Parameters<typeof HistoryItemResponseDto.fromDomain>[0][];
    total: number;
    page: number;
    pageSize: number;
    firstRecordedAt: Date | null;
    summary: {
      month: string;
      completedSessions: number;
      trainedDays: number;
      successRate: number | null;
      plannedDurationMinutes: number | null;
      knownDurationSessions: number;
    };
  }): HistoryPageResponseDto {
    const dto = new HistoryPageResponseDto();
    dto.items = page.items.map((item) =>
      HistoryItemResponseDto.fromDomain(item),
    );
    dto.total = page.total;
    dto.page = page.page;
    dto.pageSize = page.pageSize;
    dto.firstRecordedAt = page.firstRecordedAt;
    dto.summary = {
      month: page.summary.month,
      completedSessions: page.summary.completedSessions,
      trainedDays: page.summary.trainedDays,
      successRate: page.summary.successRate,
      plannedDurationMinutes: page.summary.plannedDurationMinutes,
      knownDurationSessions: page.summary.knownDurationSessions,
    };
    return dto;
  }
}
