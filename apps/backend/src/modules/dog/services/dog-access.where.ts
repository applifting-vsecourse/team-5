import { Prisma } from '@/generated/prisma/client';

export interface AccessibleDogWhereOptions {
  /**
   * When true, the owner may also access their archived dogs (e.g. direct
   * reads, restore, or viewing/replying to an archived dog's log thread).
   * Shared trainers always see only active (non-archived) dogs.
   *
   * Defaults to false (active dogs only for list/feed queries).
   */
  includeArchivedForOwner?: boolean;
}

// Single Prisma `where` filter for "owner or shared trainer" access to a dog
// (#85, #295). Shared by DogRepository, HistoryRepository,
// TrainingReplyRepository and ConversationRepository so the access rule cannot
// diverge across queries.
export function accessibleDogWhere(
  userId: string,
  options: AccessibleDogWhereOptions = {},
): Prisma.DogWhereInput {
  if (options.includeArchivedForOwner) {
    return {
      OR: [
        { ownerId: userId },
        {
          isArchived: false,
          shares: { some: { trainerId: userId } },
        },
      ],
    };
  }

  return {
    isArchived: false,
    OR: [{ ownerId: userId }, { shares: { some: { trainerId: userId } } }],
  };
}
