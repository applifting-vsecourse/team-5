import { PrismaService } from '@/core/prisma/prisma.service';
import { Injectable } from '@nestjs/common';

@Injectable()
export class TrainerActivityRepository {
  constructor(private readonly prisma: PrismaService) {}

  // Marks the dog's owner as the trainer's active client for the month.
  // Only a trainer the dog is shared with counts: the owner working on their
  // own dog is not a client relationship. Repeated work in the same month
  // keeps the single existing row.
  async recordWorkOnDog(
    trainerId: string,
    dogId: string,
    month: string,
  ): Promise<void> {
    const share = await this.prisma.dogShare.findFirst({
      where: { dogId, trainerId, dog: { ownerId: { not: trainerId } } },
      select: { dog: { select: { ownerId: true } } },
    });
    if (!share) return;
    await this.prisma.trainerClientActivity.createMany({
      data: [{ trainerId, clientId: share.dog.ownerId, month }],
      skipDuplicates: true,
    });
  }

  countActiveClients(trainerId: string, month: string): Promise<number> {
    return this.prisma.trainerClientActivity.count({
      where: { trainerId, month },
    });
  }
}
