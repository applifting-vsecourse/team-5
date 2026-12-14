import {
  AcknowledgeRepliesResult,
  TrainingReplyItem,
} from '@/modules/dog/domain/training-reply';
import { TrainingReplyRepository } from '@/modules/dog/repositories/training-reply.repository';
import { Identity } from '@/shared/auth/domain/identity';
import { Injectable } from '@nestjs/common';

@Injectable()
export class TrainingRepliesService {
  constructor(private readonly replies: TrainingReplyRepository) {}

  unread(user: Identity): Promise<TrainingReplyItem[]> {
    return this.replies.unread(user.id);
  }

  acknowledge(
    user: Identity,
    ids: string[],
  ): Promise<AcknowledgeRepliesResult> {
    return this.replies.acknowledge(user.id, ids);
  }

  async unreadIdsForTraining(
    user: Identity,
    trainingId: string,
    templateId: string,
  ): Promise<string[]> {
    const unread = await this.replies.unread(user.id);
    return unread
      .filter(
        (reply) =>
          reply.scheduledTrainingId === trainingId ||
          (reply.kind === 'PLAN_CHANGED' &&
            reply.scheduledTraining?.training.id === templateId),
      )
      .map((reply) => reply.id);
  }
}
