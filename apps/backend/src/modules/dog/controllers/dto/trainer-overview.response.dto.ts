import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class TrainerOverviewMetricsDto {
  @ApiProperty()
  activeClients!: number;

  @ApiProperty()
  newClientsThisMonth!: number;

  @ApiProperty()
  completedThisWeek!: number;

  @ApiProperty()
  weeklySessionChange!: number;

  @ApiPropertyOptional({ nullable: true })
  successRate!: number | null;

  @ApiPropertyOptional({ nullable: true })
  weeklyRateChange!: number | null;

  @ApiProperty()
  unreadNotes!: number;
}

export class TrainerOverviewDogDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty()
  color!: number;
}

export class TrainerOverviewWeekDto {
  @ApiProperty()
  from!: string;

  @ApiPropertyOptional({ nullable: true })
  successRate!: number | null;
}

export class TrainerOverviewLastTrainingDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  title!: string;

  @ApiProperty()
  completedAt!: Date;
}

export class TrainerOverviewAwaitingDto {
  @ApiProperty()
  activityId!: string;

  @ApiProperty()
  title!: string;

  @ApiProperty({ enum: ['COMPLETED', 'SKIPPED'] })
  status!: 'COMPLETED' | 'SKIPPED';

  @ApiProperty()
  completedAt!: Date;

  @ApiProperty()
  since!: Date;

  @ApiProperty({ type: TrainerOverviewDogDto })
  dog!: TrainerOverviewDogDto;
}

export class TrainerOverviewClientDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty({ type: [TrainerOverviewDogDto] })
  dogs!: TrainerOverviewDogDto[];

  @ApiPropertyOptional({ nullable: true })
  successRate!: number | null;

  @ApiProperty({ type: [TrainerOverviewWeekDto] })
  weeks!: TrainerOverviewWeekDto[];

  @ApiPropertyOptional({ type: TrainerOverviewLastTrainingDto, nullable: true })
  lastTraining!: TrainerOverviewLastTrainingDto | null;

  @ApiProperty({ type: [TrainerOverviewAwaitingDto] })
  awaiting!: TrainerOverviewAwaitingDto[];
}

export class TrainerOverviewClientRefDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  name!: string;
}

export class TrainerOverviewAttentionDto {
  @ApiProperty()
  id!: string;

  @ApiProperty({ enum: ['reply', 'inactive', 'low-success'] })
  kind!: 'reply' | 'inactive' | 'low-success';

  @ApiProperty({ type: TrainerOverviewDogDto })
  dog!: TrainerOverviewDogDto;

  @ApiProperty({ type: TrainerOverviewClientRefDto })
  client!: TrainerOverviewClientRefDto;

  @ApiProperty()
  label!: string;

  @ApiPropertyOptional({ nullable: true })
  activityId!: string | null;

  @ApiPropertyOptional({ nullable: true })
  goalId!: string | null;
}

export class TrainerOverviewMatrixCellDto {
  @ApiProperty()
  date!: string;

  @ApiPropertyOptional({ nullable: true })
  successRate!: number | null;

  @ApiPropertyOptional({ nullable: true })
  activityId!: string | null;

  @ApiPropertyOptional({ nullable: true })
  dogId!: string | null;
}

export class TrainerOverviewMatrixRowDto {
  @ApiProperty()
  clientId!: string;

  @ApiProperty()
  clientName!: string;

  @ApiProperty({ type: [TrainerOverviewDogDto] })
  dogs!: TrainerOverviewDogDto[];

  @ApiProperty({ type: [TrainerOverviewMatrixCellDto] })
  cells!: TrainerOverviewMatrixCellDto[];

  @ApiPropertyOptional({ nullable: true })
  averageSuccessRate!: number | null;
}

export class TrainerOverviewMatrixDto {
  @ApiProperty({ type: [String] })
  days!: string[];

  @ApiProperty({ type: [TrainerOverviewMatrixRowDto] })
  rows!: TrainerOverviewMatrixRowDto[];
}

export class TrainerOverviewResponseDto {
  @ApiProperty({ type: TrainerOverviewMetricsDto })
  metrics!: TrainerOverviewMetricsDto;

  @ApiProperty({ type: [TrainerOverviewClientDto] })
  clients!: TrainerOverviewClientDto[];

  @ApiProperty({ type: [TrainerOverviewAttentionDto] })
  attention!: TrainerOverviewAttentionDto[];

  @ApiProperty({ type: TrainerOverviewMatrixDto })
  activityMatrix!: TrainerOverviewMatrixDto;

  static fromDomain(overview: {
    metrics: TrainerOverviewMetricsDto;
    clients: TrainerOverviewClientDto[];
    attention: TrainerOverviewAttentionDto[];
    activityMatrix: TrainerOverviewMatrixDto;
  }): TrainerOverviewResponseDto {
    const dto = new TrainerOverviewResponseDto();
    dto.metrics = { ...overview.metrics };
    dto.clients = overview.clients.map((client) => ({
      id: client.id,
      name: client.name,
      dogs: client.dogs.map((dog) => ({
        id: dog.id,
        name: dog.name,
        color: dog.color,
      })),
      successRate: client.successRate,
      weeks: client.weeks.map((week) => ({
        from: week.from,
        successRate: week.successRate,
      })),
      lastTraining: client.lastTraining
        ? {
            id: client.lastTraining.id,
            title: client.lastTraining.title,
            completedAt: client.lastTraining.completedAt,
          }
        : null,
      awaiting: client.awaiting.map((item) => ({
        activityId: item.activityId,
        title: item.title,
        status: item.status,
        completedAt: item.completedAt,
        since: item.since,
        dog: {
          id: item.dog.id,
          name: item.dog.name,
          color: item.dog.color,
        },
      })),
    }));
    dto.attention = overview.attention.map((item) => ({
      id: item.id,
      kind: item.kind,
      dog: { id: item.dog.id, name: item.dog.name, color: item.dog.color },
      client: { id: item.client.id, name: item.client.name },
      label: item.label,
      activityId: item.activityId,
      goalId: item.goalId,
    }));
    dto.activityMatrix = {
      days: [...overview.activityMatrix.days],
      rows: overview.activityMatrix.rows.map((row) => ({
        clientId: row.clientId,
        clientName: row.clientName,
        dogs: row.dogs.map((dog) => ({
          id: dog.id,
          name: dog.name,
          color: dog.color,
        })),
        cells: row.cells.map((cell) => ({
          date: cell.date,
          successRate: cell.successRate,
          activityId: cell.activityId,
          dogId: cell.dogId,
        })),
        averageSuccessRate: row.averageSuccessRate,
      })),
    };
    return dto;
  }
}
