import { MailModule } from '@/core/email/mail.module';
import { PrismaModule } from '@/core/prisma/prisma.module';
import { BillingModule } from '@/modules/billing/billing.module';
import { AuthModule } from '@/shared/auth/auth.module';
import { Config } from '@/shared/config/config.service';
import { ConfigModule } from '@applifting-io/nestjs-decorated-config';
import { Module } from '@nestjs/common';
import { ActivitiesController } from './controllers/activities.controller';
import { ConversationController } from './controllers/conversation.controller';
import { DogNotesController } from './controllers/dog-notes.controller';
import { DogsController } from './controllers/dogs.controller';
import { GoalTemplatesController } from './controllers/goal-templates.controller';
import { GoalsController } from './controllers/goals.controller';
import { HierarchyController } from './controllers/hierarchy.controller';
import { HistoryController } from './controllers/history.controller';
import {
  MetricsController,
  OwnerMetricsController,
} from './controllers/metrics.controller';
import { PlanBlocksController } from './controllers/plan-blocks.controller';
import { TrainerOverviewController } from './controllers/trainer-overview.controller';
import { TrainingRepliesController } from './controllers/training-replies.controller';
import { TrainingsController } from './controllers/trainings.controller';
import { ActivityRepository } from './repositories/activity.repository';
import { ConversationRepository } from './repositories/conversation.repository';
import { DogNoteRepository } from './repositories/dog-note.repository';
import { DogRepository } from './repositories/dog.repository';
import { GoalTemplateRepository } from './repositories/goal-template.repository';
import { GoalRepository } from './repositories/goal.repository';
import { HierarchyRepository } from './repositories/hierarchy.repository';
import { HistoryRepository } from './repositories/history.repository';
import { MetricsRepository } from './repositories/metrics.repository';
import { PlanBlockRepository } from './repositories/plan-block.repository';
import { ScheduledTrainingRepository } from './repositories/scheduled-training.repository';
import { TrainerOverviewRepository } from './repositories/trainer-overview.repository';
import { TrainingNotificationRepository } from './repositories/training-notification.repository';
import { TrainingReminderRepository } from './repositories/training-reminder.repository';
import { TrainingReplyRepository } from './repositories/training-reply.repository';
import { ActivitiesService } from './services/activities.service';
import { ConversationService } from './services/conversation.service';
import { DogAccessService } from './services/dog-access.service';
import { DogNotesService } from './services/dog-notes.service';
import { DogPhotoService } from './services/dog-photo.service';
import { DogsService } from './services/dogs.service';
import { GoalTemplatesService } from './services/goal-templates.service';
import { GoalsService } from './services/goals.service';
import { HierarchyService } from './services/hierarchy.service';
import { HistoryService } from './services/history.service';
import { MetricsService } from './services/metrics.service';
import { PlanBlocksService } from './services/plan-blocks.service';
import { TrainerOverviewService } from './services/trainer-overview.service';
import { TrainingNotificationService } from './services/training-notification.service';
import { TrainingReminderService } from './services/training-reminder.service';
import { TrainingRepliesService } from './services/training-replies.service';
import { TrainingsService } from './services/trainings.service';

@Module({
  imports: [
    AuthModule,
    PrismaModule,
    MailModule,
    BillingModule,
    ConfigModule.forRootAsync(Config, { validate: true }),
  ],
  controllers: [
    TrainingRepliesController,
    TrainerOverviewController,
    HistoryController,
    ConversationController,
    HierarchyController,
    MetricsController,
    OwnerMetricsController,
    DogsController,
    GoalsController,
    GoalTemplatesController,
    PlanBlocksController,
    TrainingsController,
    ActivitiesController,
    DogNotesController,
  ],
  providers: [
    TrainingReplyRepository,
    TrainingRepliesService,
    TrainerOverviewRepository,
    TrainerOverviewService,
    HistoryRepository,
    HistoryService,
    ConversationRepository,
    ConversationService,
    HierarchyRepository,
    MetricsRepository,
    HierarchyService,
    MetricsService,
    DogsService,
    DogPhotoService,
    DogRepository,
    DogAccessService,
    GoalsService,
    GoalTemplatesService,
    GoalRepository,
    GoalTemplateRepository,
    PlanBlocksService,
    PlanBlockRepository,
    TrainingsService,
    ScheduledTrainingRepository,
    TrainingReminderService,
    TrainingReminderRepository,
    ActivitiesService,
    ActivityRepository,
    DogNotesService,
    DogNoteRepository,
    TrainingNotificationRepository,
    TrainingNotificationService,
  ],
  exports: [
    DogsService,
    DogPhotoService,
    DogRepository,
    GoalsService,
    GoalRepository,
    ActivitiesService,
    ActivityRepository,
    DogNotesService,
    DogNoteRepository,
    TrainingNotificationRepository,
    TrainingNotificationService,
  ],
})
export class DogModule {}
