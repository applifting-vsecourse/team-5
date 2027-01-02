// Access rules for dogs, goals, plans, trainings and records (#85), checked
// against a real PostgreSQL database through the real services and repositories.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, describe, test } from 'node:test';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../dist/generated/prisma/client.js';
import {
  recordClientActivity,
  TrainerActivityRepository,
} from '../dist/modules/billing/repositories/trainer-activity.repository.js';
import { TrainerPaymentRepository } from '../dist/modules/billing/repositories/trainer-payment.repository.js';
import { PaymentService } from '../dist/modules/billing/services/payment.service.js';
import { TariffService } from '../dist/modules/billing/services/tariff.service.js';
import { ClientRepository } from '../dist/modules/client/repositories/client.repository.js';
import { ActivityRepository } from '../dist/modules/dog/repositories/activity.repository.js';
import { ConversationRepository } from '../dist/modules/dog/repositories/conversation.repository.js';
import { DogNoteRepository } from '../dist/modules/dog/repositories/dog-note.repository.js';
import { DogRepository } from '../dist/modules/dog/repositories/dog.repository.js';
import { GoalRepository } from '../dist/modules/dog/repositories/goal.repository.js';
import { HistoryRepository } from '../dist/modules/dog/repositories/history.repository.js';
import { PlanBlockRepository } from '../dist/modules/dog/repositories/plan-block.repository.js';
import { ScheduledTrainingRepository } from '../dist/modules/dog/repositories/scheduled-training.repository.js';
import { TrainingNotificationRepository } from '../dist/modules/dog/repositories/training-notification.repository.js';
import { TrainingReplyRepository } from '../dist/modules/dog/repositories/training-reply.repository.js';
import { ActivitiesService } from '../dist/modules/dog/services/activities.service.js';
import { ConversationService } from '../dist/modules/dog/services/conversation.service.js';
import { DogAccessService } from '../dist/modules/dog/services/dog-access.service.js';
import { DogNotesService } from '../dist/modules/dog/services/dog-notes.service.js';
import { DogsService } from '../dist/modules/dog/services/dogs.service.js';
import { GoalsService } from '../dist/modules/dog/services/goals.service.js';
import { PlanBlocksService } from '../dist/modules/dog/services/plan-blocks.service.js';
import { TrainingNotificationService } from '../dist/modules/dog/services/training-notification.service.js';
import { TrainingsService } from '../dist/modules/dog/services/trainings.service.js';

const connectionString = process.env.AUTH_TEST_DATABASE_URL;
if (!connectionString)
  throw new Error(
    'Set AUTH_TEST_DATABASE_URL to an isolated, migrated PostgreSQL test database.',
  );

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});
const dogRepository = new DogRepository(prisma);
const dogAccess = new DogAccessService(dogRepository);
const dogs = new DogsService(dogRepository, dogAccess);
const activityRepository = new TrainerActivityRepository(prisma);
const tariffs = new TariffService(activityRepository);
const sentEmails = [];
const payments = new PaymentService(
  new TrainerPaymentRepository(prisma),
  activityRepository,
  { sendEmail: async (to, subject) => void sentEmails.push({ to, subject }) },
  { frontendUrl: 'http://localhost:3050' },
);
const goals = new GoalsService(new GoalRepository(prisma), dogAccess);
const blocks = new PlanBlocksService(new PlanBlockRepository(prisma), goals);
const trainings = new TrainingsService(
  new ScheduledTrainingRepository(prisma),
  goals,
  dogAccess,
);
const activities = new ActivitiesService(
  new ActivityRepository(prisma),
  dogAccess,
);
const notes = new DogNotesService(new DogNoteRepository(prisma), dogAccess);
const conversations = new ConversationService(
  new ConversationRepository(prisma),
  dogAccess,
);
const history = new HistoryRepository(prisma);
const replies = new TrainingReplyRepository(prisma);

const userIds = [];
async function createUser(role) {
  const id = randomUUID();
  await prisma.user.create({
    data: {
      id,
      name: `${role} ${id.slice(0, 4)}`,
      email: `${id}@example.com`,
      emailVerified: true,
      createdAt: new Date(),
      updatedAt: new Date(),
      role,
    },
  });
  userIds.push(id);
  return { id, email: `${id}@example.com`, name: role, role };
}

const status = (error) => error?.getStatus?.();
const rejectsWith = (httpStatus, promise) =>
  assert.rejects(promise, (error) => status(error) === httpStatus);
const inDays = (days) => {
  const date = new Date(Date.now() + days * 86_400_000);
  return date.toISOString().slice(0, 10);
};

let owner;
let trainer; // the dog is shared with this trainer
let otherTrainer; // a trainer without a share
let stranger; // an ordinary user
let dog;
let goal;
let block;
let note;

before(async () => {
  owner = await createUser('user');
  trainer = await createUser('trainer');
  otherTrainer = await createUser('trainer');
  stranger = await createUser('user');
  dog = await prisma.dog.create({
    data: {
      name: 'Rex',
      color: 1,
      ownerId: owner.id,
      disciplines: ['Poslušnost'],
    },
  });
  await prisma.clientConnection.create({
    data: { trainerId: trainer.id, clientId: owner.id },
  });
  await prisma.dogShare.create({
    data: { dogId: dog.id, trainerId: trainer.id },
  });
  goal = await goals.createGoal(owner, dog.id, { title: 'Chůze u nohy' });
  block = await blocks.createBlock(owner, goal.id, { title: 'Sedni' });
  await activities.createActivity(owner, dog.id, { title: 'Chůze' });
  note = await notes.createNote(owner, dog.id, {
    date: inDays(-2),
    title: 'Seminář',
    text: 'Poznámka jen pro psovoda',
  });
});

after(async () => {
  await prisma.user.deleteMany({ where: { id: { in: userIds } } });
  await prisma.$disconnect();
});

describe('the owner', () => {
  test('reads and edits their own dog, goals, plan, trainings, records and notes', async () => {
    assert.equal((await dogs.getDogById(owner, dog.id)).id, dog.id);
    assert.equal(
      (await dogs.updateDog(owner, dog.id, { name: 'Rexík' })).name,
      'Rexík',
    );
    assert.equal((await goals.getGoalsByDogId(owner, dog.id)).length, 1);
    assert.equal((await goals.getGoal(owner, goal.id)).id, goal.id);
    assert.equal((await blocks.getBlocks(owner, goal.id)).length, 1);
    assert.equal(
      (await activities.getActivitiesByDogId(owner, dog.id)).total,
      1,
    );
    assert.equal((await notes.getNotesByDogId(owner, dog.id)).length, 1);
    assert.equal((await notes.getNote(owner, note.id)).id, note.id);
    const week = await trainings.getWeekTrainings(owner, inDays(-1), inDays(5));
    assert.ok(Array.isArray(week));
  });
});

describe('a trainer the dog is shared with', () => {
  test('reads the dog', async () => {
    assert.equal((await dogs.getDogById(trainer, dog.id)).id, dog.id);
  });

  test('works on the goals: lists, reads, creates, edits and deletes', async () => {
    assert.equal((await goals.getGoalsByDogId(trainer, dog.id)).length, 1);
    assert.equal((await goals.getGoal(trainer, goal.id)).id, goal.id);
    const created = await goals.createGoal(trainer, dog.id, {
      title: 'Zadání od trenéra',
    });
    assert.equal(created.createdBy.id, trainer.id);
    assert.equal(
      (await goals.updateGoal(trainer, created.id, { title: 'Upraveno' }))
        .title,
      'Upraveno',
    );
    await goals.deleteGoal(trainer, created.id);
    await rejectsWith(404, goals.getGoal(owner, created.id));
  });

  test('works on the plan blocks and schedules a training', async () => {
    assert.equal((await blocks.getBlocks(trainer, goal.id)).length, 1);
    const added = await blocks.createBlock(trainer, goal.id, {
      title: 'Zůstaň',
    });
    await blocks.updateBlock(trainer, added.id, { title: 'Zůstaň 5 s' });
    await blocks.reorderBlocks(trainer, goal.id, [added.id, block.id]);
    await blocks.deleteBlock(trainer, added.id);
    const training = await trainings.scheduleTraining(
      trainer,
      goal.id,
      inDays(2),
    );
    assert.equal(training.goalId, goal.id);
    // the owner sees the training in their own week
    const week = await trainings.getWeekTrainings(owner, inDays(0), inDays(5));
    assert.ok(week.some((item) => item.id === training.id));
    // the trainer's own week is about their own dogs, not their clients' dogs
    const trainerWeek = await trainings.getWeekTrainings(
      trainer,
      inDays(0),
      inDays(5),
    );
    assert.equal(trainerWeek.length, 0);
  });

  test("reads the dog's activity records", async () => {
    assert.equal(
      (await activities.getActivitiesByDogId(trainer, dog.id)).total,
      1,
    );
  });

  test("cannot log a workout, edit the dog's profile or touch private notes (403)", async () => {
    await rejectsWith(
      403,
      activities.createActivity(trainer, dog.id, { title: 'Podvrh' }),
    );
    await rejectsWith(403, dogs.updateDog(trainer, dog.id, { name: 'Hacked' }));
    await rejectsWith(403, notes.getNotesByDogId(trainer, dog.id));
    await rejectsWith(403, notes.getNote(trainer, note.id));
    await rejectsWith(
      403,
      notes.createNote(trainer, dog.id, { title: 'x', text: 'x' }),
    );
    await rejectsWith(403, notes.updateNote(trainer, note.id, { title: 'x' }));
    await rejectsWith(403, notes.deleteNote(trainer, note.id));
    assert.equal((await dogs.getDogById(owner, dog.id)).name, 'Rexík');
    assert.equal(
      (await activities.getActivitiesByDogId(owner, dog.id)).total,
      1,
    );
    assert.equal((await notes.getNotesByDogId(owner, dog.id)).length, 1);
  });

  test('does not get the dog among their own dogs', async () => {
    assert.deepEqual(await dogs.getDogs(trainer), []);
  });
});

for (const [label, who] of [
  ['a trainer without a share', () => otherTrainer],
  ['another user', () => stranger],
]) {
  describe(label, () => {
    test('gets 404 for the dog, goals, plan, trainings and records', async () => {
      const user = who();
      await rejectsWith(404, dogs.getDogById(user, dog.id));
      await rejectsWith(404, dogs.updateDog(user, dog.id, { name: 'Hacked' }));
      await rejectsWith(404, goals.getGoalsByDogId(user, dog.id));
      await rejectsWith(404, goals.getGoal(user, goal.id));
      await rejectsWith(404, goals.createGoal(user, dog.id, { title: 'x' }));
      await rejectsWith(404, goals.updateGoal(user, goal.id, { title: 'x' }));
      await rejectsWith(404, goals.deleteGoal(user, goal.id));
      await rejectsWith(404, blocks.getBlocks(user, goal.id));
      await rejectsWith(404, blocks.createBlock(user, goal.id, { title: 'x' }));
      await rejectsWith(
        404,
        blocks.updateBlock(user, block.id, { title: 'x' }),
      );
      await rejectsWith(404, blocks.deleteBlock(user, block.id));
      await rejectsWith(
        404,
        trainings.scheduleTraining(user, goal.id, inDays(3)),
      );
      await rejectsWith(404, trainings.getGoalTrainings(user, goal.id));
      await rejectsWith(404, activities.getActivitiesByDogId(user, dog.id));
      await rejectsWith(
        404,
        activities.createActivity(user, dog.id, { title: 'x' }),
      );
      await rejectsWith(404, notes.getNotesByDogId(user, dog.id));
      await rejectsWith(404, notes.getNote(user, note.id));
      await rejectsWith(
        404,
        notes.createNote(user, dog.id, { title: 'x', text: 'x' }),
      );
      await rejectsWith(404, notes.updateNote(user, note.id, { title: 'x' }));
      await rejectsWith(404, notes.deleteNote(user, note.id));
    });

    test('gets the same 404 as for data that does not exist', async () => {
      const user = who();
      const missing = await dogs.getDogById(user, randomUUID()).catch((e) => e);
      const foreign = await dogs.getDogById(user, dog.id).catch((e) => e);
      assert.equal(status(missing), 404);
      assert.equal(status(foreign), 404);
      assert.equal(
        missing.message.replace(/ID .* not/, 'ID _ not'),
        foreign.message.replace(/ID .* not/, 'ID _ not'),
      );
    });
  });
}

describe('when the collaboration ends (#61)', () => {
  test('only the owner can remove a dog share', async () => {
    await rejectsWith(403, dogs.endSharing(trainer, dog.id, trainer.id));
    await rejectsWith(404, dogs.endSharing(stranger, dog.id, trainer.id));
    assert.ok(await dogs.getDogById(trainer, dog.id));
  });

  test('the trainer loses access to everything at once', async () => {
    const record = await prisma.workoutLog.findFirstOrThrow({
      where: { dogId: dog.id },
    });
    await prisma.trainingMessage.create({
      data: {
        workoutLogId: record.id,
        authorId: trainer.id,
        text: 'Keep this reply',
      },
    });
    await dogs.endSharing(owner, dog.id, trainer.id);
    assert.equal(
      await prisma.clientConnection.count({
        where: { trainerId: trainer.id, clientId: owner.id },
      }),
      0,
    );
    assert.equal(
      await prisma.trainingMessage.count({
        where: { workoutLogId: record.id, text: 'Keep this reply' },
      }),
      1,
    );

    await rejectsWith(404, dogs.getDogById(trainer, dog.id));
    await rejectsWith(404, goals.getGoalsByDogId(trainer, dog.id));
    await rejectsWith(404, goals.getGoal(trainer, goal.id));
    await rejectsWith(404, goals.createGoal(trainer, dog.id, { title: 'x' }));
    await rejectsWith(404, blocks.getBlocks(trainer, goal.id));
    await rejectsWith(
      404,
      trainings.scheduleTraining(trainer, goal.id, inDays(4)),
    );
    await rejectsWith(404, activities.getActivitiesByDogId(trainer, dog.id));
    await rejectsWith(404, notes.getNotesByDogId(trainer, dog.id));
    await rejectsWith(404, notes.getNote(trainer, note.id));
  });

  test('the owner keeps the plan, trainings, records and notes', async () => {
    assert.equal((await goals.getGoalsByDogId(owner, dog.id)).length, 1);
    assert.equal((await blocks.getBlocks(owner, goal.id)).length, 1);
    assert.equal(
      (await activities.getActivitiesByDogId(owner, dog.id)).total,
      1,
    );
    assert.equal((await notes.getNotesByDogId(owner, dog.id)).length, 1);
    const week = await trainings.getWeekTrainings(owner, inDays(0), inDays(5));
    assert.ok(week.length >= 1);
  });

  test('per-dog removal preserves other shares; trainer removal includes archived dogs', async () => {
    const secondDog = await prisma.dog.create({
      data: { name: 'Baryk', color: 2, ownerId: owner.id, isArchived: true },
    });
    await prisma.clientConnection.createMany({
      data: [trainer, otherTrainer].map((t) => ({
        trainerId: t.id,
        clientId: owner.id,
      })),
    });
    await prisma.dogShare.createMany({
      data: [
        { dogId: dog.id, trainerId: trainer.id },
        { dogId: secondDog.id, trainerId: trainer.id },
        { dogId: dog.id, trainerId: otherTrainer.id },
      ],
    });
    await dogs.endSharing(owner, dog.id, trainer.id);
    const clients = new ClientRepository(prisma);
    assert.ok(await clients.getClientById(owner.id, trainer.id));
    assert.equal(await clients.endCollaboration(owner.id, stranger.id), false);
    assert.equal(await clients.endCollaboration(owner.id, trainer.id), true);
    assert.equal(
      await prisma.dogShare.count({ where: { trainerId: trainer.id } }),
      0,
    );
    assert.equal(await clients.getClientById(owner.id, trainer.id), null);
    assert.ok(await dogs.getDogById(otherTrainer, dog.id));
    assert.ok(await dogs.getDogById(owner, secondDog.id));
  });
});

describe('threads, lists, archived dogs and 404 isolation (#295)', () => {
  test('owner can open and reply on an archived dog log thread without emailing shared trainer; trainer and stranger get 404 without dogId leak', async () => {
    const sentEmails = [];
    const notifications = new TrainingNotificationService(
      new TrainingNotificationRepository(prisma),
      {
        sendEmail: async (to, subject, html) => {
          sentEmails.push({ to, subject, html });
        },
      },
      { frontendUrl: 'https://trainloop.test', nodeEnv: 'test' },
    );
    const conversationsWithNotifications = new ConversationService(
      new ConversationRepository(prisma),
      dogAccess,
      notifications,
    );

    const archivedDog = await prisma.dog.create({
      data: { name: 'Archiv', color: 3, ownerId: owner.id, isArchived: true },
    });
    await prisma.dogShare.create({
      data: { dogId: archivedDog.id, trainerId: otherTrainer.id },
    });
    const log = await prisma.workoutLog.create({
      data: {
        dogId: archivedDog.id,
        authorId: owner.id,
        title: 'Archivní trénink',
        status: 'COMPLETED',
        completedAt: new Date(),
      },
    });

    // Owner can both open and reply on an archived dog's thread (no 500),
    // and the shared trainer must NOT receive an email notification.
    const detail = await conversationsWithNotifications.detail(owner, log.id);
    assert.equal(detail.id, log.id);
    const reply = await conversationsWithNotifications.reply(
      owner,
      log.id,
      'Poznámka po archivaci',
    );
    assert.equal(reply.text, 'Poznámka po archivaci');
    assert.equal(sentEmails.length, 0);

    // Archived dog stays out of active list/feed queries.
    const ownerHistoryDogs = await history.accessibleDogs(owner.id);
    assert.equal(
      ownerHistoryDogs.some((item) => item.id === archivedDog.id),
      false,
    );
    const trainerUpdates = await conversations.updates(otherTrainer);
    assert.equal(
      trainerUpdates.some((item) => item.activity.dog.id === archivedDog.id),
      false,
    );
    const trainerUnread = await replies.unread(otherTrainer.id);
    assert.equal(
      trainerUnread.some((item) => item.workoutLog?.dog.id === archivedDog.id),
      false,
    );

    // Shared trainer and stranger get generic 404 without leaking dogId.
    const missingErr = await conversations
      .record(stranger, randomUUID())
      .catch((error) => error);
    const trainerErr = await conversations
      .record(otherTrainer, log.id)
      .catch((error) => error);
    const strangerErr = await conversations
      .record(stranger, log.id)
      .catch((error) => error);

    assert.equal(status(missingErr), 404);
    assert.equal(status(trainerErr), 404);
    assert.equal(status(strangerErr), 404);
    assert.equal(trainerErr.message, missingErr.message);
    assert.equal(strangerErr.message, missingErr.message);
    assert.equal(strangerErr.message.includes(archivedDog.id), false);
    await rejectsWith(404, conversations.reply(otherTrainer, log.id, 'Nope'));
    await rejectsWith(404, conversations.reply(stranger, log.id, 'Nope'));
  });

  test('completeTraining returns generic 404 without dogId leak for a foreign training', async () => {
    const scheduled = await trainings.scheduleTraining(
      owner,
      goal.id,
      inDays(5),
    );
    const missingId = randomUUID();
    const missingErr = await trainings
      .completeTraining(stranger, missingId, {})
      .catch((error) => error);
    const foreignErr = await trainings
      .completeTraining(stranger, scheduled.id, {})
      .catch((error) => error);

    assert.equal(status(missingErr), 404);
    assert.equal(status(foreignErr), 404);
    assert.equal(
      foreignErr.message.replace(scheduled.id, '_'),
      missingErr.message.replace(missingId, '_'),
    );
    assert.equal(foreignErr.message.includes(dog.id), false);
  });
});

describe('training notification digests after unshare or archive (#293)', () => {
  const createNotificationHarness = () => {
    const sentEmails = [];
    const emailService = {
      sendEmail: async (to, subject, html) => {
        sentEmails.push({ to, subject, html });
      },
    };
    const notificationRepo = new TrainingNotificationRepository(prisma);
    const notifications = new TrainingNotificationService(
      notificationRepo,
      emailService,
      { frontendUrl: 'https://trainloop.test', nodeEnv: 'test' },
    );
    return { notifications, sentEmails };
  };

  test('queued message -> endSharing -> flushDueDigests sends no email', async () => {
    const { notifications, sentEmails } = createNotificationHarness();
    const digestDog = await prisma.dog.create({
      data: { name: 'DigestRex', color: 1, ownerId: owner.id },
    });
    await prisma.clientConnection.upsert({
      where: {
        trainerId_clientId: { trainerId: trainer.id, clientId: owner.id },
      },
      create: { trainerId: trainer.id, clientId: owner.id },
      update: {},
    });
    await prisma.dogShare.create({
      data: { dogId: digestDog.id, trainerId: trainer.id },
    });
    const log = await prisma.workoutLog.create({
      data: { dogId: digestDog.id, authorId: owner.id, title: 'Přivolání' },
    });

    const t0 = new Date('2026-11-19T10:00:00Z');
    const t1 = new Date('2026-11-19T10:20:00Z');
    const tFlush = new Date('2026-11-19T11:05:00Z');

    await notifications.notifyNewRecord(log.id, owner.id, 'První zpráva', t0);
    assert.equal(sentEmails.length, 1);

    await notifications.notifyMessage(log.id, owner.id, 'Soukromá zpráva', t1);
    assert.equal(
      await prisma.trainingEmailNotificationEvent.count({
        where: {
          notification: { workoutLogId: log.id, recipientId: trainer.id },
        },
      }),
      1,
    );

    await dogs.endSharing(owner, digestDog.id, trainer.id);
    assert.equal(
      await prisma.trainingEmailNotification.count({
        where: { workoutLogId: log.id, recipientId: trainer.id },
      }),
      0,
    );

    const flushed = await notifications.flushDueDigests(tFlush);
    assert.equal(flushed, 0);
    assert.equal(sentEmails.length, 1);
  });

  test('queued message -> endCollaboration -> flushDueDigests sends no email', async () => {
    const { notifications, sentEmails } = createNotificationHarness();
    const clients = new ClientRepository(prisma);
    const digestDog = await prisma.dog.create({
      data: { name: 'CollabRex', color: 2, ownerId: owner.id },
    });
    await prisma.clientConnection.upsert({
      where: {
        trainerId_clientId: { trainerId: trainer.id, clientId: owner.id },
      },
      create: { trainerId: trainer.id, clientId: owner.id },
      update: {},
    });
    await prisma.dogShare.create({
      data: { dogId: digestDog.id, trainerId: trainer.id },
    });
    const log = await prisma.workoutLog.create({
      data: { dogId: digestDog.id, authorId: owner.id, title: 'Chůze' },
    });

    const t0 = new Date('2026-11-19T10:00:00Z');
    const t1 = new Date('2026-11-19T10:20:00Z');
    const tFlush = new Date('2026-11-19T11:05:00Z');

    await notifications.notifyNewRecord(log.id, owner.id, 'Záznam', t0);
    await notifications.notifyMessage(log.id, owner.id, 'Tajná zpráva', t1);

    assert.equal(await clients.endCollaboration(owner.id, trainer.id), true);
    assert.equal(
      await prisma.trainingEmailNotification.count({
        where: { workoutLogId: log.id, recipientId: trainer.id },
      }),
      0,
    );

    const flushed = await notifications.flushDueDigests(tFlush);
    assert.equal(flushed, 0);
    assert.equal(sentEmails.length, 1);
  });

  test('queued message -> archive dog -> flushDueDigests skips trainer and clears queue, owner still receives digest', async () => {
    const { notifications, sentEmails } = createNotificationHarness();
    const archiveDog = await prisma.dog.create({
      data: { name: 'ArchiveRex', color: 3, ownerId: owner.id },
    });
    await prisma.clientConnection.upsert({
      where: {
        trainerId_clientId: { trainerId: trainer.id, clientId: owner.id },
      },
      create: { trainerId: trainer.id, clientId: owner.id },
      update: {},
    });
    await prisma.dogShare.create({
      data: { dogId: archiveDog.id, trainerId: trainer.id },
    });
    const log = await prisma.workoutLog.create({
      data: { dogId: archiveDog.id, authorId: owner.id, title: 'Odložení' },
    });

    const t0 = new Date('2026-11-19T10:00:00Z');
    const t1 = new Date('2026-11-19T10:20:00Z');
    const tFlush = new Date('2026-11-19T11:05:00Z');

    // Queue a digest for the trainer
    await notifications.notifyNewRecord(log.id, owner.id, 'První', t0);
    await notifications.notifyMessage(
      log.id,
      owner.id,
      'Druhá pro trenéra',
      t1,
    );
    // Queue a digest for the owner
    await notifications.notifyMessage(log.id, trainer.id, 'Odpověď 1', t0);
    await notifications.notifyMessage(log.id, trainer.id, 'Odpověď 2', t1);
    assert.equal(sentEmails.length, 2);

    // Owner archives the dog before the digest flushes
    await dogs.archiveDog(owner, archiveDog.id);

    const flushed = await notifications.flushDueDigests(tFlush);
    assert.equal(flushed, 1);
    assert.equal(sentEmails.length, 3);
    assert.equal(sentEmails[2].to, owner.email);
    assert.equal(
      await prisma.trainingEmailNotificationEvent.count({
        where: {
          notification: { workoutLogId: log.id, recipientId: trainer.id },
        },
      }),
      0,
    );
  });
});

describe('trainer tariff: active clients (#392)', () => {
  test('counts each client the trainer worked with once per month, and nothing else', async () => {
    const tariffTrainer = await createUser('trainer');
    const planned = await createUser('user'); // trainer edits the plan
    const answered = await createUser('user'); // trainer replies to a record
    const idle = await createUser('user'); // only works on their own dog
    const dogOf = async (client) => {
      const created = await prisma.dog.create({
        data: { name: 'Pes', color: 1, ownerId: client.id },
      });
      await prisma.clientConnection.create({
        data: { trainerId: tariffTrainer.id, clientId: client.id },
      });
      await prisma.dogShare.create({
        data: { dogId: created.id, trainerId: tariffTrainer.id },
      });
      return created;
    };
    const plannedDog = await dogOf(planned);
    const answeredDog = await dogOf(answered);
    const idleDog = await dogOf(idle);
    const current = async () =>
      (await tariffs.getCurrentTariff(tariffTrainer)).activeClients;

    assert.equal(await current(), 0);

    // The handlers' own work, and the trainer only reading, count for nobody.
    const idleGoal = await goals.createGoal(idle, idleDog.id, {
      title: 'Vlastní cíl',
    });
    await blocks.createBlock(idle, idleGoal.id, { title: 'Krok' });
    const record = await activities.createActivity(answered, answeredDog.id, {
      title: 'Trénink',
    });
    await goals.getGoalsByDogId(tariffTrainer, idleDog.id);
    assert.equal(await current(), 0);

    // Plan work and scheduling, repeated, still make one active client.
    const trainerGoal = await goals.createGoal(tariffTrainer, plannedDog.id, {
      title: 'Přivolání',
    });
    await blocks.createBlock(tariffTrainer, trainerGoal.id, { title: 'Krok' });
    await trainings.scheduleTraining(tariffTrainer, trainerGoal.id, inDays(1));
    assert.equal(await current(), 1);

    // A reply to a record is the second client.
    await conversations.reply(tariffTrainer, record.id, 'Super, jen tak dál');
    assert.equal(await current(), 2);

    // Deleting the work does not take the month back.
    await goals.deleteGoal(tariffTrainer, trainerGoal.id);
    const tariff = await tariffs.getCurrentTariff(tariffTrainer);
    assert.equal(tariff.activeClients, 2);
    assert.equal(tariff.amountCzk, 0);

    // A new month starts from zero.
    const nextMonth = new Date(Date.now() + 32 * 86_400_000);
    assert.equal(
      (await tariffs.getCurrentTariff(tariffTrainer, nextMonth)).activeClients,
      0,
    );

    // The other trainer of this file is unaffected.
    assert.equal(
      (await tariffs.getCurrentTariff(otherTrainer)).activeClients,
      0,
    );
  });

  // Review of #395 (MartinIndra02).
  test('one handler with two shared dogs is one client, and ending the collaboration keeps the month', async () => {
    const trainerOfTwo = await createUser('trainer');
    const handler = await createUser('user');
    await prisma.clientConnection.create({
      data: { trainerId: trainerOfTwo.id, clientId: handler.id },
    });
    const sharedDog = async (name) => {
      const created = await prisma.dog.create({
        data: { name, color: 1, ownerId: handler.id },
      });
      await prisma.dogShare.create({
        data: { dogId: created.id, trainerId: trainerOfTwo.id },
      });
      return created;
    };
    const rex = await sharedDog('Rex');
    const bella = await sharedDog('Bella');
    const activeClients = async () =>
      (await tariffs.getCurrentTariff(trainerOfTwo)).activeClients;

    await goals.createGoal(trainerOfTwo, rex.id, { title: 'Přivolání' });
    await goals.createGoal(trainerOfTwo, bella.id, { title: 'Aport' });
    assert.equal(await activeClients(), 1);

    await dogs.endSharing(handler, rex.id, trainerOfTwo.id);
    assert.equal(await activeClients(), 1, 'unsharing one dog keeps the month');
    assert.equal(
      await new ClientRepository(prisma).endCollaboration(
        handler.id,
        trainerOfTwo.id,
      ),
      true,
    );
    assert.equal(await activeClients(), 1, 'ending the collaboration keeps it');
  });

  test('work recorded on an archived dog counts for nobody, whatever the caller', async () => {
    const archiveTrainer = await createUser('trainer');
    const handler = await createUser('user');
    const archived = await prisma.dog.create({
      data: { name: 'Stařík', color: 1, ownerId: handler.id, isArchived: true },
    });
    await prisma.dogShare.create({
      data: { dogId: archived.id, trainerId: archiveTrainer.id },
    });
    await recordClientActivity(prisma, {
      trainerId: archiveTrainer.id,
      dogId: archived.id,
      month: '2027-01',
    });
    assert.equal(
      await prisma.trainerClientActivity.count({
        where: { trainerId: archiveTrainer.id },
      }),
      0,
    );
  });

  // A failed activity write must not leave the work saved: a retry would
  // then save a second copy (review of #395). The trigger fails only this
  // test's trainer, so other tests writing activity are unaffected.
  test('a failed activity write keeps neither the work nor the activity, and a retry saves each once', async () => {
    const failingTrainer = await createUser('trainer');
    const client = await createUser('user');
    const clientDog = await prisma.dog.create({
      data: { name: 'Pes', color: 1, ownerId: client.id },
    });
    await prisma.clientConnection.create({
      data: { trainerId: failingTrainer.id, clientId: client.id },
    });
    await prisma.dogShare.create({
      data: { dogId: clientDog.id, trainerId: failingTrainer.id },
    });
    const record = await activities.createActivity(client, clientDog.id, {
      title: 'Trénink',
    });
    const clientGoal = await goals.createGoal(client, clientDog.id, {
      title: 'Přivolání',
    });
    const counts = async () => ({
      messages: await prisma.trainingMessage.count({
        where: { workoutLogId: record.id, authorId: failingTrainer.id },
      }),
      goals: await prisma.trainingGoal.count({
        where: { dogId: clientDog.id, createdById: failingTrainer.id },
      }),
      planned: await prisma.scheduledTraining.count({
        where: { goalId: clientGoal.id, createdById: failingTrainer.id },
      }),
      activity: await prisma.trainerClientActivity.count({
        where: { trainerId: failingTrainer.id },
      }),
    });
    const work = () => [
      () => conversations.reply(failingTrainer, record.id, 'Super'),
      () => goals.createGoal(failingTrainer, clientDog.id, { title: 'Aport' }),
      () =>
        trainings.scheduleTraining(failingTrainer, clientGoal.id, inDays(4)),
    ];

    await prisma.$executeRawUnsafe(`
      CREATE FUNCTION fail_activity_392() RETURNS trigger AS $$
      BEGIN
        IF NEW."trainerId" = '${failingTrainer.id}' THEN
          RAISE EXCEPTION 'activity write failed';
        END IF;
        RETURN NEW;
      END $$ LANGUAGE plpgsql`);
    await prisma.$executeRawUnsafe(`
      CREATE TRIGGER fail_activity_392 BEFORE INSERT ON trainer_client_activity
      FOR EACH ROW EXECUTE FUNCTION fail_activity_392()`);
    try {
      for (const attempt of work()) {
        await assert.rejects(attempt(), /activity write failed/);
      }
      assert.deepEqual(await counts(), {
        messages: 0,
        goals: 0,
        planned: 0,
        activity: 0,
      });
    } finally {
      await prisma.$executeRawUnsafe(
        'DROP TRIGGER fail_activity_392 ON trainer_client_activity',
      );
      await prisma.$executeRawUnsafe('DROP FUNCTION fail_activity_392()');
    }

    for (const attempt of work()) await attempt();
    assert.deepEqual(await counts(), {
      messages: 1,
      goals: 1,
      planned: 1,
      activity: 1,
    });
  });
});

describe('simulated payment of the last month (#393)', () => {
  // What the trainer confirms: the outcome and the statement they were shown.
  const confirm = (outcome, statement) => ({
    outcome,
    month: statement.month,
    amountCzk: statement.amountCzk,
    activeClients: statement.activeClients,
  });

  test('stores every attempt, pays a month once and keeps the paid amount', async () => {
    const payer = await createUser('trainer');
    const clients = await Promise.all(
      Array.from({ length: 6 }, () => createUser('user')),
    );
    // 10 March in Prague: February is the month to pay.
    const now = new Date('2027-03-10T12:00:00Z');
    await prisma.trainerClientActivity.createMany({
      data: clients.slice(0, 5).map((client) => ({
        trainerId: payer.id,
        clientId: client.id,
        month: '2027-02',
      })),
    });

    const due = await payments.getPreviousMonthStatement(payer, now);
    assert.equal(due.month, '2027-02');
    assert.equal(due.amountCzk, 98);
    assert.equal(due.status, 'DUE');

    const declined = await payments.payPreviousMonth(
      payer,
      confirm('decline', due),
      now,
    );
    assert.equal(declined.status, 'DECLINED');
    assert.equal(declined.statement.status, 'DUE');
    assert.ok(declined.statement.lastDeclinedAt);

    // Two clicks at once: exactly one succeeds, the other sees it paid.
    const results = await Promise.allSettled([
      payments.payPreviousMonth(payer, confirm('success', due), now),
      payments.payPreviousMonth(payer, confirm('success', due), now),
    ]);
    assert.equal(results.filter((r) => r.status === 'fulfilled').length, 1);
    assert.equal(
      status(results.find((r) => r.status === 'rejected').reason),
      409,
    );

    // Work recorded for February later does not change what was paid.
    await prisma.trainerClientActivity.create({
      data: { trainerId: payer.id, clientId: clients[5].id, month: '2027-02' },
    });
    const paid = await payments.getPreviousMonthStatement(payer, now);
    assert.equal(paid.status, 'PAID');
    assert.equal(paid.amountCzk, 98);
    assert.equal(paid.activeClients, 5);

    const attempts = await prisma.trainerPayment.findMany({
      where: { trainerId: payer.id },
      orderBy: { createdAt: 'asc' },
    });
    assert.deepEqual(
      attempts.map((a) => [a.month, a.status, a.amountCzk, a.activeClients]),
      [
        ['2027-02', 'DECLINED', 98, 5],
        ['2027-02', 'SUCCEEDED', 98, 5],
      ],
    );
    assert.deepEqual(
      sentEmails.filter((e) => e.to === payer.email).map((e) => e.subject),
      ['Platba za únor 2027 se nezdařila', 'Platba za únor 2027 proběhla'],
    );
  });

  test('a free month has nothing to pay', async () => {
    const freeTrainer = await createUser('trainer');
    const now = new Date('2027-03-10T12:00:00Z');
    const statement = await payments.getPreviousMonthStatement(
      freeTrainer,
      now,
    );
    assert.equal(statement.status, 'NOTHING_DUE');
    await rejectsWith(
      409,
      payments.payPreviousMonth(
        freeTrainer,
        confirm('success', statement),
        now,
      ),
    );
    assert.equal(
      await prisma.trainerPayment.count({
        where: { trainerId: freeTrainer.id },
      }),
      0,
    );
  });

  // Review of #397: the POST is bound to the statement the trainer saw.
  test('refuses a statement from before midnight on the 1st, storing and emailing nothing', async () => {
    const payer = await createUser('trainer');
    const clients = await Promise.all(
      Array.from({ length: 5 }, () => createUser('user')),
    );
    const activity = (month, count) =>
      clients.slice(0, count).map((client) => ({
        trainerId: payer.id,
        clientId: client.id,
        month,
      }));
    // December: 4 clients, 49 Kč. January: 5 clients, 98 Kč.
    await prisma.trainerClientActivity.createMany({
      data: [...activity('2026-12', 4), ...activity('2027-01', 5)],
    });
    // 23:59:59 on 31 January in Prague, then two seconds later.
    const shownAt = new Date('2027-01-31T22:59:59Z');
    const confirmedAt = new Date('2027-01-31T23:00:01Z');

    const shown = await payments.getPreviousMonthStatement(payer, shownAt);
    assert.equal(shown.month, '2026-12');
    assert.equal(shown.amountCzk, 49);

    await rejectsWith(
      409,
      payments.payPreviousMonth(payer, confirm('success', shown), confirmedAt),
    );
    assert.equal(
      await prisma.trainerPayment.count({ where: { trainerId: payer.id } }),
      0,
    );
    assert.equal(sentEmails.filter((e) => e.to === payer.email).length, 0);

    // The refreshed statement is January, and confirming that one pays it.
    const refreshed = await payments.getPreviousMonthStatement(
      payer,
      confirmedAt,
    );
    assert.equal(refreshed.month, '2027-01');
    assert.equal(refreshed.amountCzk, 98);
    const paid = await payments.payPreviousMonth(
      payer,
      confirm('success', refreshed),
      confirmedAt,
    );
    assert.equal(paid.statement.month, '2027-01');
    assert.equal(paid.statement.status, 'PAID');
  });

  test('refuses when a deleted client changed the amount after it was shown', async () => {
    const payer = await createUser('trainer');
    const clients = await Promise.all(
      Array.from({ length: 5 }, () => createUser('user')),
    );
    const now = new Date('2027-03-10T12:00:00Z');
    await prisma.trainerClientActivity.createMany({
      data: clients.map((client) => ({
        trainerId: payer.id,
        clientId: client.id,
        month: '2027-02',
      })),
    });
    const shown = await payments.getPreviousMonthStatement(payer, now);
    assert.equal(shown.amountCzk, 98);

    // The client deletes their account: their activity goes with it.
    await prisma.user.delete({ where: { id: clients[4].id } });

    await rejectsWith(
      409,
      payments.payPreviousMonth(payer, confirm('success', shown), now),
    );
    assert.equal(
      await prisma.trainerPayment.count({ where: { trainerId: payer.id } }),
      0,
    );
    assert.equal(sentEmails.filter((e) => e.to === payer.email).length, 0);

    const refreshed = await payments.getPreviousMonthStatement(payer, now);
    assert.deepEqual([refreshed.activeClients, refreshed.amountCzk], [4, 49]);
    const paid = await payments.payPreviousMonth(
      payer,
      confirm('success', refreshed),
      now,
    );
    assert.equal(paid.statement.amountCzk, 49);
  });
});
