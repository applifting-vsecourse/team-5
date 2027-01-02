import { PrismaService } from '@/core/prisma/prisma.service';
import { Prisma } from '@/generated/prisma/client';
import { ClientActivity } from '@/modules/billing/domain/client-activity';
import { Injectable } from '@nestjs/common';

// Run in the transaction of the work being counted, after its writes: if
// either fails, neither is kept, and a retry cannot leave a second copy of the
// work behind. Marks the dog's owner as the trainer's active client for the
// month. Only a trainer the dog is shared with counts: the owner working on
// their own dog is not a client relationship, and an archived dog is not
// worked on. The query checks both itself rather than trusting the caller. Repeated work in the same month
// keeps the single existing row.
export async function recordClientActivity(
  tx: Prisma.TransactionClient,
  activity: ClientActivity | undefined,
): Promise<void> {
  if (!activity) return;
  const { trainerId, dogId, month } = activity;
  const share = await tx.dogShare.findFirst({
    where: {
      dogId,
      trainerId,
      dog: { ownerId: { not: trainerId }, isArchived: false },
    },
    select: { dog: { select: { ownerId: true } } },
  });
  if (!share) return;
  await tx.trainerClientActivity.createMany({
    data: [{ trainerId, clientId: share.dog.ownerId, month }],
    skipDuplicates: true,
  });
}

@Injectable()
export class TrainerActivityRepository {
  constructor(private readonly prisma: PrismaService) {}

  countActiveClients(trainerId: string, month: string): Promise<number> {
    return this.prisma.trainerClientActivity.count({
      where: { trainerId, month },
    });
  }
}
