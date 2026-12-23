import {
  AcknowledgeRepliesResult,
  TrainingReplyItem,
} from '@/modules/dog/domain/training-reply';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class TrainingReplyDogSummaryDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty()
  color!: number;
}

export class TrainingReplyWorkoutLogDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  title!: string;

  @ApiProperty({ type: TrainingReplyDogSummaryDto })
  dog!: TrainingReplyDogSummaryDto;
}

export class TrainingReplyTrainingRefDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  title!: string;
}

export class TrainingReplyWorkoutLogRefDto {
  @ApiProperty()
  id!: string;
}

export class TrainingReplyScheduledTrainingDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  date!: Date;

  @ApiProperty({ type: TrainingReplyTrainingRefDto })
  training!: TrainingReplyTrainingRefDto;

  @ApiProperty({ type: TrainingReplyDogSummaryDto })
  dog!: TrainingReplyDogSummaryDto;

  @ApiPropertyOptional({ type: TrainingReplyWorkoutLogRefDto, nullable: true })
  workoutLog!: TrainingReplyWorkoutLogRefDto | null;
}

export class TrainingReplyResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  recipientId!: string;

  @ApiPropertyOptional({ nullable: true })
  workoutLogId!: string | null;

  @ApiPropertyOptional({ nullable: true })
  scheduledTrainingId!: string | null;

  @ApiProperty()
  kind!: string;

  @ApiProperty()
  createdAt!: Date;

  @ApiPropertyOptional({ type: TrainingReplyWorkoutLogDto, nullable: true })
  workoutLog!: TrainingReplyWorkoutLogDto | null;

  @ApiPropertyOptional({
    type: TrainingReplyScheduledTrainingDto,
    nullable: true,
  })
  scheduledTraining!: TrainingReplyScheduledTrainingDto | null;

  static fromDomain(item: TrainingReplyItem): TrainingReplyResponseDto {
    const dto = new TrainingReplyResponseDto();
    dto.id = item.id;
    dto.recipientId = item.recipientId;
    dto.workoutLogId = item.workoutLogId;
    dto.scheduledTrainingId = item.scheduledTrainingId;
    dto.kind = item.kind;
    dto.createdAt = item.createdAt;
    dto.workoutLog = item.workoutLog
      ? {
          id: item.workoutLog.id,
          title: item.workoutLog.title,
          dog: {
            id: item.workoutLog.dog.id,
            name: item.workoutLog.dog.name,
            color: item.workoutLog.dog.color,
          },
        }
      : null;
    dto.scheduledTraining = item.scheduledTraining
      ? {
          id: item.scheduledTraining.id,
          date: item.scheduledTraining.date,
          training: {
            id: item.scheduledTraining.training.id,
            title: item.scheduledTraining.training.title,
          },
          dog: {
            id: item.scheduledTraining.dog.id,
            name: item.scheduledTraining.dog.name,
            color: item.scheduledTraining.dog.color,
          },
          workoutLog: item.scheduledTraining.workoutLog
            ? { id: item.scheduledTraining.workoutLog.id }
            : null,
        }
      : null;
    return dto;
  }
}

export class AcknowledgeRepliesResponseDto {
  @ApiProperty()
  ok!: boolean;

  static fromDomain(
    result: AcknowledgeRepliesResult,
  ): AcknowledgeRepliesResponseDto {
    const dto = new AcknowledgeRepliesResponseDto();
    dto.ok = result.ok;
    return dto;
  }
}
