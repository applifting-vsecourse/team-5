import { TrainerActivityService } from '@/modules/billing/services/trainer-activity.service';
import { ConversationRepository } from '@/modules/dog/repositories/conversation.repository';
import { DogAccessService } from '@/modules/dog/services/dog-access.service';
import { TrainingNotificationService } from '@/modules/dog/services/training-notification.service';
import { Identity } from '@/shared/auth/domain/identity';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { mock } from 'jest-mock-extended';
import { ConversationService } from './conversation.service';

describe('training conversations', () => {
  it.each([false, true])(
    'shows the initial note once (saved message: %s)',
    async (saved) => {
      const repo = mock<ConversationRepository>();
      const access = mock<DogAccessService>();
      const createdAt = new Date('2026-11-01');
      const author = { id: 'owner', name: 'Owner' };
      const opening = {
        id: 'message',
        workoutLogId: 'record',
        authorId: author.id,
        author,
        text: 'First comment',
        createdAt,
      };
      repo.record.mockResolvedValue({
        id: 'record',
        dogId: 'dog',
        authorId: author.id,
        author,
        completedAt: createdAt,
        note: 'First comment',
        dog: { id: 'dog', ownerId: author.id, shares: [] },
        handledBy: [],
        messages: saved ? [opening] : [],
      } as never);
      const service = new ConversationService(
        repo,
        access,
        mock<TrainerActivityService>(),
      );
      const user = new Identity(
        'owner',
        'owner@example.test',
        'Owner',
        'owner',
      );
      const result = await service.detail(user, 'record');
      expect(result.messages).toHaveLength(1);
      expect(result.messages[0]).toMatchObject({
        text: 'First comment',
        author,
        createdAt,
      });
    },
  );

  it('checks the current dog share before returning a thread or inserting a reply', async () => {
    const repo = mock<ConversationRepository>();
    const access = mock<DogAccessService>();
    repo.record.mockResolvedValue({
      id: 'record',
      dogId: 'other-dog',
    } as never);
    access.getAccessibleDog.mockRejectedValue(new NotFoundException());
    const service = new ConversationService(
      repo,
      access,
      mock<TrainerActivityService>(),
    );
    const user = new Identity(
      'outsider',
      'outsider@example.test',
      'Other',
      'owner',
    );
    await expect(service.detail(user, 'record')).rejects.toThrow(
      NotFoundException,
    );
    await expect(service.reply(user, 'record', 'Unauthorized')).rejects.toThrow(
      NotFoundException,
    );
    expect(repo.reply).not.toHaveBeenCalled();
  });
  it('uses the authenticated author and trims a permitted reply', async () => {
    const repo = mock<ConversationRepository>();
    const access = mock<DogAccessService>();
    const notifications = mock<TrainingNotificationService>();
    repo.record.mockResolvedValue({
      id: 'record',
      dogId: 'shared-dog',
    } as never);
    repo.reply.mockResolvedValue({
      id: 'message',
      workoutLogId: 'record',
      authorId: 'trainer',
      text: 'Reply',
      createdAt: new Date(),
      author: { id: 'trainer', name: 'Trainer' },
    });
    const activity = mock<TrainerActivityService>();
    const service = new ConversationService(
      repo,
      access,
      activity,
      notifications,
    );
    const user = new Identity(
      'trainer',
      'trainer@example.test',
      'Trainer',
      'trainer',
    );
    await service.reply(user, 'record', '  Reply  ');
    expect(activity.recordWorkOnDog).toHaveBeenCalledWith(user, 'shared-dog');
    expect(access.getAccessibleDog).toHaveBeenCalledWith(user, 'shared-dog');
    expect(repo.reply).toHaveBeenCalledWith('record', 'trainer', 'Reply');
    expect(notifications.notifyMessage).toHaveBeenCalledWith(
      'record',
      'trainer',
      'Reply',
    );
  });

  it('returns plan blocks when the record is tied to a training', async () => {
    const repo = mock<ConversationRepository>();
    const access = mock<DogAccessService>();
    repo.record.mockResolvedValue({
      id: 'record',
      dogId: 'shared-dog',
      goalId: 'goal-1',
      dog: {
        id: 'shared-dog',
        name: 'Rex',
        color: 1,
        ownerId: 'owner-1',
        shares: [{ createdAt: new Date('2026-10-01') }],
      },
      handledBy: [],
      title: 'Park',
      completedAt: new Date('2026-11-01'),
      successRate: 80,
      note: null,
      videoUrl: null,
      mistakeDetails: [],
      focus: null,
      repeatedMistakes: null,
      sleepQuality: 'POOR',
      environment: 'TRAINING_GROUND',
      status: 'COMPLETED',
      training: {
        title: 'Přivolání',
        steps: [
          { id: 's1', title: 'Píšťalka', position: 0 },
          { id: 's2', title: 'Sedni', position: 1 },
        ],
      },
      messages: [],
    } as never);
    const service = new ConversationService(
      repo,
      access,
      mock<TrainerActivityService>(),
    );
    const user = new Identity(
      'trainer',
      'trainer@example.test',
      'Trainer',
      'trainer',
    );
    await expect(service.detail(user, 'record')).resolves.toMatchObject({
      goalId: 'goal-1',
      dog: { id: 'shared-dog', name: 'Rex', color: 1, ownerId: 'owner-1' },
      sleepQuality: 'POOR',
      environment: 'TRAINING_GROUND',
      goal: {
        title: 'Přivolání',
        blocks: [
          { id: 's1', title: 'Píšťalka', position: 0 },
          { id: 's2', title: 'Sedni', position: 1 },
        ],
      },
    });
  });

  it('returns null goalId for an unplanned training record', async () => {
    const repo = mock<ConversationRepository>();
    const access = mock<DogAccessService>();
    repo.record.mockResolvedValue({
      id: 'record',
      dogId: 'shared-dog',
      goalId: null,
      dog: {
        id: 'shared-dog',
        name: 'Rex',
        color: 1,
        ownerId: 'owner-1',
        shares: [{ createdAt: new Date('2026-10-01') }],
      },
      handledBy: [],
      title: 'Volný trénink',
      completedAt: new Date('2026-11-01'),
      successRate: null,
      note: null,
      videoUrl: null,
      mistakeDetails: [],
      focus: null,
      repeatedMistakes: null,
      status: 'COMPLETED',
      training: null,
      messages: [],
    } as never);
    const service = new ConversationService(
      repo,
      access,
      mock<TrainerActivityService>(),
    );
    const user = new Identity(
      'trainer',
      'trainer@example.test',
      'Trainer',
      'trainer',
    );
    await expect(service.detail(user, 'record')).resolves.toMatchObject({
      goalId: null,
      goal: null,
    });
  });

  it('does not leak the foreign dog ID in 404 when accessing another user record (#295)', async () => {
    const repo = mock<ConversationRepository>();
    const access = mock<DogAccessService>();
    repo.record.mockResolvedValueOnce(null);
    repo.record.mockResolvedValueOnce({
      id: 'foreign-record',
      dogId: 'secret-dog-id',
    } as never);
    access.getAccessibleDog.mockRejectedValue(
      new NotFoundException('Dog with ID secret-dog-id not found'),
    );
    const service = new ConversationService(
      repo,
      access,
      mock<TrainerActivityService>(),
    );
    const user = new Identity(
      'outsider',
      'outsider@example.test',
      'Other',
      'owner',
    );

    const missing: unknown = await service
      .record(user, 'missing-record')
      .catch((error: unknown) => error);
    const foreign: unknown = await service
      .record(user, 'foreign-record')
      .catch((error: unknown) => error);

    expect(missing).toBeInstanceOf(NotFoundException);
    expect(foreign).toBeInstanceOf(NotFoundException);
    expect((foreign as NotFoundException).message).toBe(
      'Training record not found',
    );
    expect((foreign as NotFoundException).message).toBe(
      (missing as NotFoundException).message,
    );
    expect((foreign as NotFoundException).message).not.toContain(
      'secret-dog-id',
    );
  });

  it('returns a clean 404 when repository.reply finds the record no longer accessible (#295)', async () => {
    const repo = mock<ConversationRepository>();
    const access = mock<DogAccessService>();
    const notifications = mock<TrainingNotificationService>();
    repo.record.mockResolvedValue({
      id: 'record',
      dogId: 'dog-1',
    } as never);
    repo.reply.mockResolvedValue(null);
    const service = new ConversationService(
      repo,
      access,
      mock<TrainerActivityService>(),
      notifications,
    );
    const user = new Identity('owner', 'owner@example.test', 'Owner', 'owner');

    await expect(service.reply(user, 'record', 'Hello')).rejects.toThrow(
      new NotFoundException('Training record not found'),
    );
    expect(notifications.notifyMessage).not.toHaveBeenCalled();
  });

  describe('čeká na reakci (#83)', () => {
    const sharedRecord = (extra: Record<string, unknown> = {}) => ({
      id: 'record',
      dogId: 'shared-dog',
      authorId: 'owner-1',
      author: { id: 'owner-1', name: 'Owner' },
      completedAt: new Date('2026-11-01T10:00:00Z'),
      note: 'Jak dál?',
      dog: {
        id: 'shared-dog',
        name: 'Rex',
        color: 1,
        ownerId: 'owner-1',
        shares: [{ createdAt: new Date('2026-10-01') }],
      },
      handledBy: [],
      training: null,
      messages: [],
      ...extra,
    });
    const trainer = new Identity(
      'trainer',
      'trainer@example.test',
      'Trainer',
      'trainer',
    );
    const owner = new Identity(
      'owner-1',
      'owner@example.test',
      'Owner',
      'user',
    );

    it('tells a sharing trainer that the client note waits, but not the owner', async () => {
      const repo = mock<ConversationRepository>();
      repo.record.mockResolvedValue(sharedRecord() as never);
      const service = new ConversationService(
        repo,
        mock<DogAccessService>(),
        mock<TrainerActivityService>(),
      );

      const forTrainer = await service.detail(trainer, 'record');
      expect(forTrainer.awaitingReaction).toBe(true);
      expect(forTrainer.dog).not.toHaveProperty('shares');

      repo.record.mockResolvedValue(
        sharedRecord({ dog: { ...sharedRecord().dog, shares: [] } }) as never,
      );
      expect((await service.detail(owner, 'record')).awaitingReaction).toBe(
        false,
      );
    });

    it('stops waiting once the trainer marked the record handled', async () => {
      const repo = mock<ConversationRepository>();
      repo.record.mockResolvedValue(
        sharedRecord({
          handledBy: [{ handledAt: new Date('2026-11-02') }],
        }) as never,
      );
      const service = new ConversationService(
        repo,
        mock<DogAccessService>(),
        mock<TrainerActivityService>(),
      );
      expect((await service.detail(trainer, 'record')).awaitingReaction).toBe(
        false,
      );
    });

    it('lets only a trainer with access mark a record handled', async () => {
      const repo = mock<ConversationRepository>();
      const access = mock<DogAccessService>();
      repo.record.mockResolvedValue(sharedRecord() as never);
      const service = new ConversationService(
        repo,
        access,
        mock<TrainerActivityService>(),
      );

      await service.markHandled(trainer, 'record');
      expect(access.getAccessibleDog).toHaveBeenCalledWith(
        trainer,
        'shared-dog',
      );
      expect(repo.markHandled).toHaveBeenCalledWith('record', 'trainer');

      repo.markHandled.mockClear();
      await expect(service.markHandled(owner, 'record')).rejects.toThrow(
        ForbiddenException,
      );
      access.getAccessibleDog.mockRejectedValue(new NotFoundException());
      await expect(service.markHandled(trainer, 'record')).rejects.toThrow(
        NotFoundException,
      );
      expect(repo.markHandled).not.toHaveBeenCalled();
    });
  });
});
