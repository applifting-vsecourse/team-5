import { clientActivity } from '@/modules/billing/domain/client-activity';
import { awaitingReactionSince } from '@/modules/dog/domain/awaiting-reaction';
import { walkOrder } from '@/modules/dog/domain/step-order';
import { presentTrainingMessage } from '@/modules/dog/domain/training-message';
import { ConversationRepository } from '@/modules/dog/repositories/conversation.repository';
import { DogAccessService } from '@/modules/dog/services/dog-access.service';
import { TrainingNotificationService } from '@/modules/dog/services/training-notification.service';
import { Identity } from '@/shared/auth/domain/identity';
import {
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';

@Injectable()
export class ConversationService {
  constructor(
    private readonly repository: ConversationRepository,
    private readonly access: DogAccessService,
    @Optional() private readonly notifications?: TrainingNotificationService,
  ) {}

  async updates(user: Identity) {
    const rows = await this.repository.updates(user.id);
    return rows.map((row) => ({
      ...presentTrainingMessage(row),
      activity: row.workoutLog,
    }));
  }

  async record(user: Identity, id: string) {
    const row = await this.repository.record(id, user.id);
    if (!row) throw new NotFoundException('Training record not found');
    try {
      await this.access.getAccessibleDog(user, row.dogId);
    } catch (error) {
      // Report the record, not its dog: the dog's ID must not leak to a caller
      // who cannot see it (#295).
      if (error instanceof NotFoundException) {
        throw new NotFoundException('Training record not found');
      }
      throw error;
    }
    return row;
  }

  async detail(user: Identity, id: string) {
    const row = await this.record(user, id);
    const { shares, ...dog } = row.dog;
    const messages = row.messages.map(presentTrainingMessage);
    // Older records stored the opening message only as a note.
    if (
      row.note?.trim() &&
      !row.messages.some(
        (message) =>
          message.authorId === row.authorId &&
          message.text === row.note?.trim(),
      )
    ) {
      messages.unshift(
        presentTrainingMessage({
          id: `note-${row.id}`,
          workoutLogId: row.id,
          authorId: row.authorId,
          author: row.author,
          text: row.note.trim(),
          createdAt: row.completedAt,
        }),
      );
    }
    return {
      id: row.id,
      dog,
      goalId: row.goalId ?? null,
      title: row.title,
      completedAt: row.completedAt,
      successRate: row.successRate,
      note: row.note,
      videoUrl: row.videoUrl,
      mistakeDetails: row.mistakeDetails,
      focus: row.focus,
      repeatedMistakes: row.repeatedMistakes,
      sleepQuality: row.sleepQuality,
      environment: row.environment,
      status: row.status,
      goal: row.training
        ? {
            title: row.training.title,
            blocks: walkOrder(row.training.steps).map((step) => ({
              id: step.id,
              title: step.title,
              position: step.position,
            })),
          }
        : null,
      // Only a sharing trainer has a queue (#83); the owner never waits.
      awaitingReaction: Boolean(
        dog.ownerId !== user.id &&
        shares[0] &&
        awaitingReactionSince(row, {
          ownerId: dog.ownerId,
          trainerId: user.id,
          sharedSince: shares[0].createdAt,
        }),
      ),
      unreadReplyIds: [
        ...(row.unreadReplies ?? []),
        ...(row.scheduledTraining?.unreadReplies ?? []),
      ].map((reply) => reply.id),
      messages,
    };
  }

  async markHandled(user: Identity, id: string) {
    const row = await this.record(user, id);
    if (row.dog.ownerId === user.id) {
      throw new ForbiddenException('Only a trainer can mark a record handled');
    }
    await this.repository.markHandled(id, user.id);
  }

  async reply(user: Identity, id: string, text: string) {
    const row = await this.record(user, id);
    const trimmed = text.trim();
    // The reply and the trainer's active client commit together (#392);
    // the notification goes out only after both are saved.
    const created = await this.repository.reply(
      id,
      user.id,
      trimmed,
      clientActivity(user, row.dogId),
    );
    if (!created) throw new NotFoundException('Training record not found');
    const message = presentTrainingMessage(created);
    await this.notifications?.notifyMessage(id, user.id, trimmed);
    return message;
  }
}
