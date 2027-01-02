import { PrismaService } from '@/core/prisma/prisma.service';
import {
  emptyTrainerProfile,
  TrainerProfile,
} from '@/modules/client/domain/trainer-profile';
import { Injectable } from '@nestjs/common';

const profileSelect = { disciplines: true, bio: true, contact: true } as const;

@Injectable()
export class TrainerProfileRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findByTrainerId(trainerId: string): Promise<TrainerProfile> {
    const profile = await this.prisma.trainerProfile.findUnique({
      where: { userId: trainerId },
      select: profileSelect,
    });
    return profile ?? emptyTrainerProfile();
  }

  async save(
    trainerId: string,
    profile: TrainerProfile,
  ): Promise<TrainerProfile> {
    return this.prisma.trainerProfile.upsert({
      where: { userId: trainerId },
      create: { userId: trainerId, ...profile },
      update: profile,
      select: profileSelect,
    });
  }

  // A handler may read the introduction of a trainer they are connected to or
  // share a dog with (#92). Anyone else gets "not found".
  async isVisibleTo(trainerId: string, viewerId: string): Promise<boolean> {
    const [connection, share] = await Promise.all([
      this.prisma.clientConnection.findUnique({
        where: { trainerId_clientId: { trainerId, clientId: viewerId } },
        select: { id: true },
      }),
      this.prisma.dogShare.findFirst({
        where: { trainerId, dog: { ownerId: viewerId } },
        select: { id: true },
      }),
    ]);
    return connection !== null || share !== null;
  }
}
