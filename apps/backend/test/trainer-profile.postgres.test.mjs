// Trainer profile (#92) against a real PostgreSQL database: column limits,
// cascade on account deletion, who may read it and the invitation payload.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, test } from 'node:test';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../dist/generated/prisma/client.js';
import { ClientRepository } from '../dist/modules/client/repositories/client.repository.js';
import { TrainerProfileRepository } from '../dist/modules/client/repositories/trainer-profile.repository.js';
import { ClientsService } from '../dist/modules/client/services/clients.service.js';
import { TrainerProfileService } from '../dist/modules/client/services/trainer-profile.service.js';

const connectionString = process.env.AUTH_TEST_DATABASE_URL;
if (!connectionString)
  throw new Error(
    'Set AUTH_TEST_DATABASE_URL to an isolated, migrated PostgreSQL test database.',
  );

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});
const profiles = new TrainerProfileService(new TrainerProfileRepository(prisma));
// Verification needs only the repository; e-mail and config stay unused.
const clients = new ClientsService(
  new ClientRepository(prisma),
  undefined,
  undefined,
);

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
const empty = { disciplines: [], bio: null, contact: null };

let trainer;
let connectedClient;
let dogOwner;
let stranger;

before(async () => {
  trainer = await createUser('trainer');
  connectedClient = await createUser('user');
  dogOwner = await createUser('user');
  stranger = await createUser('user');
  await prisma.clientConnection.create({
    data: { trainerId: trainer.id, clientId: connectedClient.id },
  });
  const dog = await prisma.dog.create({
    data: { name: 'Rex', color: 1, ownerId: dogOwner.id },
  });
  await prisma.dogShare.create({
    data: { dogId: dog.id, trainerId: trainer.id },
  });
});

after(async () => {
  await prisma.user.deleteMany({ where: { id: { in: userIds } } });
  await prisma.$disconnect();
});

test('a trainer without a saved profile has an empty one', async () => {
  assert.deepEqual(await profiles.getOwnProfile(trainer), empty);
});

test('saving twice updates one row with normalized values', async () => {
  await profiles.updateOwnProfile(trainer, {
    disciplines: ['Agility'],
    bio: 'První verze',
  });
  const saved = await profiles.updateOwnProfile(trainer, {
    disciplines: [' Poslušnost ', 'poslušnost', 'Nosework'],
    bio: 'a'.repeat(300),
    contact: ' trener@example.com ',
  });
  assert.deepEqual(saved, {
    disciplines: ['Poslušnost', 'Nosework'],
    bio: 'a'.repeat(300),
    contact: 'trener@example.com',
  });
  assert.equal(
    await prisma.trainerProfile.count({ where: { userId: trainer.id } }),
    1,
  );
});

test('the database refuses an introduction over 300 characters', async () => {
  await assert.rejects(
    prisma.trainerProfile.update({
      where: { userId: trainer.id },
      data: { bio: 'a'.repeat(301) },
    }),
  );
});

test('connected and dog-sharing handlers see the profile, others get 404', async () => {
  const expected = await profiles.getOwnProfile(trainer);
  assert.deepEqual(
    await profiles.getProfileFor(connectedClient, trainer.id),
    expected,
  );
  assert.deepEqual(await profiles.getProfileFor(dogOwner, trainer.id), expected);
  await assert.rejects(
    profiles.getProfileFor(stranger, trainer.id),
    (error) => status(error) === 404,
  );
});

test('invitation verification carries the trainer profile', async () => {
  const code = randomUUID().replace(/-/g, '').slice(0, 8).toUpperCase();
  await prisma.invitation.create({
    data: {
      code,
      trainerId: trainer.id,
      expiresAt: new Date(Date.now() + 86_400_000),
    },
  });
  const verified = await clients.verifyInvitation(code);
  assert.deepEqual(
    verified.trainerProfile,
    await profiles.getOwnProfile(trainer),
  );
});

test('deleting the trainer account removes the profile', async () => {
  const leaving = await createUser('trainer');
  await profiles.updateOwnProfile(leaving, { disciplines: ['Stopa'] });
  await prisma.user.delete({ where: { id: leaving.id } });
  assert.equal(
    await prisma.trainerProfile.count({ where: { userId: leaving.id } }),
    0,
  );
});
