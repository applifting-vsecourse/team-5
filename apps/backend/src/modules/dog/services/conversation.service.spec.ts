import { ConversationRepository } from '@/modules/dog/repositories/conversation.repository';
import { DogAccessService } from '@/modules/dog/services/dog-access.service';
import { TrainingNotificationService } from '@/modules/dog/services/training-notification.service';
import { Identity } from '@/shared/auth/domain/identity';
import { NotFoundException } from '@nestjs/common';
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
        messages: saved ? [opening] : [],
      } as never);
      const service = new ConversationService(repo, access);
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
    const service = new ConversationService(repo, access);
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
    const service = new ConversationService(repo, access, notifications);
    const user = new Identity(
      'trainer',
      'trainer@example.test',
      'Trainer',
      'trainer',
    );
    await service.reply(user, 'record', '  Reply  ');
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
      dog: { id: 'shared-dog', name: 'Rex', color: 1, ownerId: 'owner-1' },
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
    const service = new ConversationService(repo, access);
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
      dog: { id: 'shared-dog', name: 'Rex', color: 1, ownerId: 'owner-1' },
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
    const service = new ConversationService(repo, access);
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
    const service = new ConversationService(repo, access);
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
    const service = new ConversationService(repo, access, notifications);
    const user = new Identity('owner', 'owner@example.test', 'Owner', 'owner');

    await expect(service.reply(user, 'record', 'Hello')).rejects.toThrow(
      new NotFoundException('Training record not found'),
    );
    expect(notifications.notifyMessage).not.toHaveBeenCalled();
  });
});
