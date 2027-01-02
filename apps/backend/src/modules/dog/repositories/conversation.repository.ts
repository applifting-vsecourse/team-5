import { PrismaService } from '@/core/prisma/prisma.service';
import { ClientActivity } from '@/modules/billing/domain/client-activity';
import { recordClientActivity } from '@/modules/billing/repositories/trainer-activity.repository';
import { accessibleDogWhere } from '@/modules/dog/repositories/dog-access.where';
import { Injectable } from '@nestjs/common';
import { recordMessageReply } from './training-reply.repository';

const messageInclude = {
  author: { select: { id: true, name: true } },
} as const;

@Injectable()
export class ConversationRepository {
  constructor(private readonly prisma: PrismaService) {}

  updates(userId: string) {
    return this.prisma.trainingMessage.findMany({
      where: {
        workoutLog: {
          dog: accessibleDogWhere(userId),
        },
      },
      include: {
        ...messageInclude,
        workoutLog: {
          select: {
            id: true,
            title: true,
            dog: { select: { id: true, name: true, color: true } },
          },
        },
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: 30,
    });
  }

  record(id: string, userId?: string) {
    return this.prisma.workoutLog.findUnique({
      where: { id },
      include: {
        unreadReplies: {
          where: { recipientId: userId ?? '' },
          select: { id: true },
        },
        scheduledTraining: {
          select: {
            unreadReplies: {
              where: { recipientId: userId ?? '' },
              select: { id: true },
            },
          },
        },
        author: { select: { id: true, name: true } },
        dog: {
          select: {
            id: true,
            name: true,
            color: true,
            ownerId: true,
            shares: {
              where: { trainerId: userId ?? '' },
              select: { createdAt: true },
            },
          },
        },
        handledBy: {
          where: { trainerId: userId ?? '' },
          select: { handledAt: true },
        },
        training: {
          select: {
            title: true,
            steps: {
              // parentId + position feed walkOrder in ConversationService.detail (#67).
              orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
              select: {
                id: true,
                parentId: true,
                title: true,
                position: true,
              },
            },
          },
        },
        messages: {
          include: messageInclude,
          orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        },
      },
    });
  }

  // Vyřízeno (#83): takes the record out of this trainer's queue until the
  // client writes again. Repeating it only moves the moment forward.
  async markHandled(workoutLogId: string, trainerId: string) {
    const handledAt = new Date();
    await this.prisma.handledRecord.upsert({
      where: { trainerId_workoutLogId: { trainerId, workoutLogId } },
      create: { trainerId, workoutLogId, handledAt },
      update: { handledAt },
    });
  }

  reply(
    workoutLogId: string,
    authorId: string,
    text: string,
    activity?: ClientActivity,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const record = await tx.workoutLog.findFirst({
        where: {
          id: workoutLogId,
          dog: accessibleDogWhere(authorId, { includeArchivedForOwner: true }),
        },
        select: { id: true },
      });
      if (!record) return null;
      const message = await tx.trainingMessage.create({
        data: { workoutLogId, authorId, text },
        include: messageInclude,
      });
      await recordMessageReply(tx, workoutLogId, authorId);
      await recordClientActivity(tx, activity);
      return message;
    });
  }
}
