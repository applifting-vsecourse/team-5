import {
  FocusLevel,
  MistakeLevel,
  SleepQuality,
  TrainingEnvironment,
  WorkoutStatus,
} from '@/modules/dog/domain/enums';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ConversationAuthorResponseDto {
  @ApiPropertyOptional({ nullable: true })
  id!: string | null;

  @ApiProperty()
  name!: string;
}

export class TrainingMessageResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  workoutLogId!: string;

  @ApiProperty()
  text!: string;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty({ type: ConversationAuthorResponseDto })
  author!: ConversationAuthorResponseDto;

  static fromDomain(message: {
    id: string;
    workoutLogId: string;
    text: string;
    createdAt: Date;
    author: { id: string | null; name: string };
  }): TrainingMessageResponseDto {
    const dto = new TrainingMessageResponseDto();
    dto.id = message.id;
    dto.workoutLogId = message.workoutLogId;
    dto.text = message.text;
    dto.createdAt = message.createdAt;
    dto.author = {
      id: message.author.id,
      name: message.author.name,
    };
    return dto;
  }
}

export class ConversationUpdateDogDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty()
  color!: number;
}

export class ConversationUpdateActivityDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  title!: string;

  @ApiProperty({ type: ConversationUpdateDogDto })
  dog!: ConversationUpdateDogDto;
}

export class ConversationUpdateResponseDto extends TrainingMessageResponseDto {
  @ApiProperty({ type: ConversationUpdateActivityDto })
  activity!: ConversationUpdateActivityDto;

  static override fromDomain(item: {
    id: string;
    workoutLogId: string;
    text: string;
    createdAt: Date;
    author: { id: string | null; name: string };
    activity: {
      id: string;
      title: string;
      dog: { id: string; name: string; color: number };
    };
  }): ConversationUpdateResponseDto {
    const dto = new ConversationUpdateResponseDto();
    dto.id = item.id;
    dto.workoutLogId = item.workoutLogId;
    dto.text = item.text;
    dto.createdAt = item.createdAt;
    dto.author = {
      id: item.author.id,
      name: item.author.name,
    };
    dto.activity = {
      id: item.activity.id,
      title: item.activity.title,
      dog: {
        id: item.activity.dog.id,
        name: item.activity.dog.name,
        color: item.activity.dog.color,
      },
    };
    return dto;
  }
}

export class ConversationDetailDogDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty()
  color!: number;

  @ApiProperty()
  ownerId!: string;
}

export class ConversationGoalStepDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  title!: string;

  @ApiProperty()
  position!: number;
}

export class ConversationGoalDto {
  @ApiProperty()
  title!: string;

  @ApiProperty({ type: [ConversationGoalStepDto] })
  blocks!: ConversationGoalStepDto[];
}

export class ConversationDetailResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty({ type: ConversationDetailDogDto })
  dog!: ConversationDetailDogDto;

  @ApiPropertyOptional({ nullable: true })
  goalId!: string | null;

  @ApiProperty()
  title!: string;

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

  @ApiPropertyOptional({ enum: FocusLevel, nullable: true })
  focus!: FocusLevel | null;

  @ApiPropertyOptional({ enum: MistakeLevel, nullable: true })
  repeatedMistakes!: MistakeLevel | null;

  @ApiPropertyOptional({ enum: SleepQuality, nullable: true })
  sleepQuality!: SleepQuality | null;

  @ApiPropertyOptional({ enum: TrainingEnvironment, nullable: true })
  environment!: TrainingEnvironment | null;

  @ApiProperty({ enum: WorkoutStatus })
  status!: WorkoutStatus;

  @ApiPropertyOptional({ type: ConversationGoalDto, nullable: true })
  goal!: ConversationGoalDto | null;

  @ApiProperty()
  awaitingReaction!: boolean;

  @ApiProperty({ type: [String] })
  unreadReplyIds!: string[];

  @ApiProperty({ type: [TrainingMessageResponseDto] })
  messages!: TrainingMessageResponseDto[];

  static fromDomain(detail: {
    id: string;
    dog: { id: string; name: string; color: number; ownerId: string };
    goalId: string | null;
    title: string;
    completedAt: Date;
    successRate: number | null;
    note: string | null;
    videoUrl: string | null;
    mistakeDetails: string[];
    focus: FocusLevel | null;
    repeatedMistakes: MistakeLevel | null;
    sleepQuality: SleepQuality | null;
    environment: TrainingEnvironment | null;
    status: WorkoutStatus;
    goal: {
      title: string;
      blocks: { id: string; title: string; position: number }[];
    } | null;
    awaitingReaction: boolean;
    unreadReplyIds: string[];
    messages: {
      id: string;
      workoutLogId: string;
      text: string;
      createdAt: Date;
      author: { id: string | null; name: string };
    }[];
  }): ConversationDetailResponseDto {
    const dto = new ConversationDetailResponseDto();
    dto.id = detail.id;
    dto.dog = {
      id: detail.dog.id,
      name: detail.dog.name,
      color: detail.dog.color,
      ownerId: detail.dog.ownerId,
    };
    dto.goalId = detail.goalId;
    dto.title = detail.title;
    dto.completedAt = detail.completedAt;
    dto.successRate = detail.successRate;
    dto.note = detail.note;
    dto.videoUrl = detail.videoUrl;
    dto.mistakeDetails = detail.mistakeDetails;
    dto.focus = detail.focus;
    dto.repeatedMistakes = detail.repeatedMistakes;
    dto.sleepQuality = detail.sleepQuality;
    dto.environment = detail.environment;
    dto.status = detail.status;
    dto.goal = detail.goal
      ? {
          title: detail.goal.title,
          blocks: detail.goal.blocks.map((block) => ({
            id: block.id,
            title: block.title,
            position: block.position,
          })),
        }
      : null;
    dto.awaitingReaction = detail.awaitingReaction;
    dto.unreadReplyIds = detail.unreadReplyIds;
    dto.messages = detail.messages.map((message) =>
      TrainingMessageResponseDto.fromDomain(message),
    );
    return dto;
  }
}
