import { PrismaService } from '@/core/prisma/prisma.service';
import { accessibleDogWhere } from '@/modules/dog/services/dog-access.where';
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
        dog: { select: { id: true, name: true, color: true, ownerId: true } },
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

  reply(workoutLogId: string, authorId: string, text: string) {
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
      return message;
    });
  }
}
