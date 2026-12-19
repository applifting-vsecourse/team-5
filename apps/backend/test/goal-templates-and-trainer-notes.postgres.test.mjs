// Real PostgreSQL integration tests for GoalTemplateRepository, TrainerNoteRepository,
// and DogRepository.endSharing cleanup (#363 / CR #350).
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, describe, test } from 'node:test';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../dist/generated/prisma/client.js';
import { TrainerNoteRepository } from '../dist/modules/client/repositories/trainer-note.repository.js';
import { TrainerNotesService } from '../dist/modules/client/services/trainer-notes.service.js';
import { DogRepository } from '../dist/modules/dog/repositories/dog.repository.js';
import { GoalTemplateRepository } from '../dist/modules/dog/repositories/goal-template.repository.js';
import { GoalRepository } from '../dist/modules/dog/repositories/goal.repository.js';
import { DogAccessService } from '../dist/modules/dog/services/dog-access.service.js';
import { GoalTemplatesService } from '../dist/modules/dog/services/goal-templates.service.js';
import { GoalsService } from '../dist/modules/dog/services/goals.service.js';

const connectionString = process.env.AUTH_TEST_DATABASE_URL;
if (!connectionString) {
  throw new Error(
    'Set AUTH_TEST_DATABASE_URL to an isolated, migrated PostgreSQL test database.',
  );
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

const dogRepository = new DogRepository(prisma);
const dogAccess = new DogAccessService(dogRepository);
const goalRepository = new GoalRepository(prisma);
const goals = new GoalsService(goalRepository, dogAccess);
const templateRepository = new GoalTemplateRepository(prisma);
const goalTemplates = new GoalTemplatesService(
  goals,
  dogAccess,
  templateRepository,
);
const trainerNoteRepository = new TrainerNoteRepository(prisma);
const trainerNotes = new TrainerNotesService(trainerNoteRepository);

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

let owner;
let trainerA;
let trainerB;
let trainerC;
let dogA;
let dogB;
let archivedDog;

before(async () => {
  owner = await createUser('user');
  trainerA = await createUser('trainer');
  trainerB = await createUser('trainer');
  // Not connected to the owner at all.
  trainerC = await createUser('trainer');

  dogA = await prisma.dog.create({
    data: {
      name: 'Rex',
      color: 1,
      ownerId: owner.id,
      disciplines: ['Poslušnost'],
    },
  });
  dogB = await prisma.dog.create({
    data: {
      name: 'Alík',
      color: 2,
      ownerId: owner.id,
      disciplines: ['Poslušnost', 'Nosework'],
    },
  });
  archivedDog = await prisma.dog.create({
    data: {
      name: 'Baryk',
      color: 3,
      ownerId: owner.id,
      isArchived: true,
      disciplines: ['Poslušnost'],
    },
  });

  // Both trainerA and trainerB are connected to owner;
  // trainerA has dogA + dogB + archivedDog, trainerB has only dogB.
  await prisma.clientConnection.createMany({
    data: [
      { trainerId: trainerA.id, clientId: owner.id },
      { trainerId: trainerB.id, clientId: owner.id },
    ],
  });
  await prisma.dogShare.createMany({
    data: [
      { dogId: dogA.id, trainerId: trainerA.id },
      { dogId: dogB.id, trainerId: trainerA.id },
      { dogId: archivedDog.id, trainerId: trainerA.id },
      { dogId: dogB.id, trainerId: trainerB.id },
    ],
  });
});

after(async () => {
  await prisma.user.deleteMany({ where: { id: { in: userIds } } });
  await prisma.$disconnect();
});

describe('GoalTemplateRepository & GoalTemplatesService in PostgreSQL (#363)', () => {
  test('saves snapshot with active trainings/steps/subSteps, enforces case-insensitive clash, isolates trainers, copies active trainings only, and keeps copied goals after template delete', async () => {
    const sourceGoal = await goals.createGoal(trainerA, dogA.id, {
      title: 'Přivolání',
      discipline: 'Poslušnost',
      principle: 'Odměňuj u nohy',
      criterion: 'Přiběhne do 3 s',
    });

    const activeTraining = await prisma.goalTraining.create({
      data: {
        goalId: sourceGoal.id,
        title: 'Lekce 1',
        position: 0,
        isArchived: false,
      },
    });
    const archivedTraining = await prisma.goalTraining.create({
      data: {
        goalId: sourceGoal.id,
        title: 'Archivovaná lekce',
        position: 1,
        isArchived: true,
      },
    });
    const parentStep = await prisma.planBlock.create({
      data: {
        goalId: sourceGoal.id,
        trainingId: activeTraining.id,
        position: 0,
        title: 'Základní přivolání',
        durationMinutes: 5,
        instruction: 'Na 5 m',
        criterion: 'Bez váhání',
      },
    });
    await prisma.planBlock.create({
      data: {
        goalId: sourceGoal.id,
        trainingId: activeTraining.id,
        parentId: parentStep.id,
        position: 0,
        title: 'Oční kontakt',
        durationMinutes: 2,
      },
    });
    await prisma.planBlock.create({
      data: {
        goalId: sourceGoal.id,
        trainingId: archivedTraining.id,
        position: 0,
        title: 'Starý krok',
        durationMinutes: 3,
      },
    });

    const saved = await goalTemplates.saveFromGoal(
      trainerA,
      sourceGoal.id,
      'Přivolání základ',
    );
    assert.equal(saved.title, 'Přivolání základ');
    assert.equal(saved.discipline, 'Poslušnost');

    // Case-insensitive title clash on same discipline returns 409
    await rejectsWith(
      409,
      goalTemplates.saveFromGoal(trainerA, sourceGoal.id, 'přivolání ZÁKLAD'),
    );

    // saveFromGoal with replaceTemplateId replaces existing owned template without clashing with itself
    const replaced = await goalTemplates.saveFromGoal(
      trainerA,
      sourceGoal.id,
      'Přivolání základ',
      saved.id,
    );
    assert.equal(replaced.id, saved.id);

    // listForDog returns templates matching the dog's active disciplines
    const forDogB = await goalTemplates.listForDog(trainerA, dogB.id);
    assert.deepEqual(
      forDogB.map((item) => item.id),
      [saved.id],
    );

    // GoalTemplatesService.update exercises replaceOwned + findOrCreateDiscipline
    const updatedTemplate = await goalTemplates.update(trainerA, saved.id, {
      title: 'Přivolání pokročilé',
      discipline: 'Nosework',
      principle: 'Klidný start',
      criterion: 'Vždy na první povel',
      trainings: saved.content.trainings,
    });
    assert.equal(updatedTemplate.title, 'Přivolání pokročilé');
    assert.equal(updatedTemplate.discipline, 'Nosework');

    // Restore original discipline/title for the apply assertion below
    await goalTemplates.update(trainerA, saved.id, {
      title: 'Přivolání základ',
      discipline: 'Poslušnost',
      principle: saved.content.principle,
      criterion: saved.content.criterion,
      trainings: saved.content.trainings,
    });

    // Trainer B cannot see, update, delete, or apply Trainer A's template even onto dogB which Trainer B shares
    assert.deepEqual(await goalTemplates.listOwn(trainerB), []);
    await rejectsWith(404, goalTemplates.getOwn(trainerB, saved.id));
    await rejectsWith(404, goalTemplates.remove(trainerB, saved.id));
    await rejectsWith(404, goalTemplates.apply(trainerB, dogB.id, saved.id));
    await rejectsWith(403, goalTemplates.listOwn(owner));

    // Trainer B's own template cannot be applied onto dogA, which is not shared with Trainer B
    const goalOfB = await goals.createGoal(trainerB, dogB.id, {
      title: 'Aport',
      discipline: 'Poslušnost',
    });
    const templateOfB = await goalTemplates.saveFromGoal(
      trainerB,
      goalOfB.id,
      'Aport základ',
    );
    await rejectsWith(
      404,
      goalTemplates.apply(trainerB, dogA.id, templateOfB.id),
    );
    assert.equal(
      await prisma.trainingGoal.count({
        where: { dogId: dogA.id, title: 'Aport základ' },
      }),
      0,
    );

    // Applying template onto dogB copies only active trainings with steps and subSteps
    const copied = await goalTemplates.apply(trainerA, dogB.id, saved.id);
    assert.equal(copied.dogId, dogB.id);
    assert.equal(copied.title, 'Přivolání základ');

    const copiedTrainings = await prisma.goalTraining.findMany({
      where: { goalId: copied.id },
      include: { steps: { orderBy: [{ position: 'asc' }, { id: 'asc' }] } },
    });
    assert.equal(copiedTrainings.length, 1);
    assert.equal(copiedTrainings[0].title, 'Lekce 1');
    const topSteps = copiedTrainings[0].steps.filter(
      (s) => s.parentId === null,
    );
    const subSteps = copiedTrainings[0].steps.filter(
      (s) => s.parentId !== null,
    );
    assert.equal(topSteps.length, 1);
    assert.equal(topSteps[0].title, 'Základní přivolání');
    assert.equal(subSteps.length, 1);
    assert.equal(subSteps[0].parentId, topSteps[0].id);
    assert.equal(subSteps[0].title, 'Oční kontakt');

    // Deleting the template leaves the copied goal and its steps intact
    await goalTemplates.remove(trainerA, saved.id);
    await rejectsWith(404, goalTemplates.getOwn(trainerA, saved.id));
    const survivingGoal = await prisma.trainingGoal.findUnique({
      where: { id: copied.id },
    });
    assert.ok(survivingGoal);
  });
});

describe('TrainerNoteRepository, TrainerNotesService & DogRepository.endSharing in PostgreSQL (#363)', () => {
  test('isolates private notes between connected trainers, excludes archived dogs, and cleans up notes on endSharing', async () => {
    const generalNoteA = await trainerNotes.createNote(trainerA, owner.id, {
      title: 'Obecná poznámka A',
      text: 'Domluva na dalším týdnu',
      date: '2026-12-01',
      isPinned: false,
    });
    const dogANoteA = await trainerNotes.createNote(trainerA, owner.id, {
      dogId: dogA.id,
      title: 'Připnutá poznámka Rex',
      text: 'Citlivý na zvuky',
      date: '2026-11-20',
      isPinned: true,
    });
    const dogBNoteA = await trainerNotes.createNote(trainerA, owner.id, {
      dogId: dogB.id,
      title: 'Poznámka Alík',
      text: 'Výborný nos',
      date: '2026-12-02',
      isPinned: false,
    });
    // Insert a note directly for the archived shared dog to verify getNotesByClient hides it
    await prisma.trainerNote.create({
      data: {
        trainerId: trainerA.id,
        clientId: owner.id,
        dogId: archivedDog.id,
        date: new Date('2026-12-03'),
        title: 'Archivovaný pes',
        text: 'Skrytá v aktivním přehledu',
        isPinned: false,
      },
    });
    const noteB = await trainerNotes.createNote(trainerB, owner.id, {
      dogId: dogB.id,
      title: 'Poznámka trenéra B',
      text: 'Soukromé pro trenéra B',
      date: '2026-12-04',
      isPinned: false,
    });

    // Trainer A sees pinned first, then newest date; excludes archivedDog and Trainer B's note
    const visibleToA = await trainerNotes.getNotesByClient(trainerA, owner.id);
    assert.deepEqual(
      visibleToA.map((n) => n.id),
      [dogANoteA.id, dogBNoteA.id, generalNoteA.id],
    );

    // Trainer A happy-path CRUD: getNote, updateNote (pin + dogId switch), deleteNote
    const fetchedA = await trainerNotes.getNote(trainerA, generalNoteA.id);
    assert.equal(fetchedA.id, generalNoteA.id);
    const updatedA = await trainerNotes.updateNote(trainerA, generalNoteA.id, {
      title: 'Upravená obecná poznámka A',
      isPinned: true,
    });
    assert.equal(updatedA.title, 'Upravená obecná poznámka A');
    assert.equal(updatedA.isPinned, true);
    const tempNoteA = await trainerNotes.createNote(trainerA, owner.id, {
      dogId: dogA.id,
      title: 'Dočasná poznámka',
      text: 'Ke smazání',
      date: '2026-12-05',
    });
    const deletedA = await trainerNotes.deleteNote(trainerA, tempNoteA.id);
    assert.equal(deletedA.id, tempNoteA.id);
    await rejectsWith(404, trainerNotes.getNote(trainerA, tempNoteA.id));

    // Trainer B (connected to same client) sees only Trainer B's note and cannot read/update/delete Trainer A's note
    const visibleToB = await trainerNotes.getNotesByClient(trainerB, owner.id);
    assert.deepEqual(
      visibleToB.map((n) => n.id),
      [noteB.id],
    );
    await rejectsWith(404, trainerNotes.getNote(trainerB, dogANoteA.id));
    await rejectsWith(
      404,
      trainerNotes.updateNote(trainerB, dogANoteA.id, { title: 'Přepis' }),
    );
    await rejectsWith(404, trainerNotes.deleteNote(trainerB, dogANoteA.id));

    // dogB is shared with both trainers, so only the author check keeps Trainer A's note private
    await rejectsWith(404, trainerNotes.getNote(trainerB, dogBNoteA.id));
    await rejectsWith(
      404,
      trainerNotes.updateNote(trainerB, dogBNoteA.id, { title: 'Přepis' }),
    );
    await rejectsWith(404, trainerNotes.deleteNote(trainerB, dogBNoteA.id));
    const untouchedDogBNoteA = await prisma.trainerNote.findUnique({
      where: { id: dogBNoteA.id },
    });
    assert.equal(untouchedDogBNoteA.title, 'Poznámka Alík');

    // A trainer without any connection to the client cannot list, create or read notes
    await rejectsWith(404, trainerNotes.getNotesByClient(trainerC, owner.id));
    await rejectsWith(
      404,
      trainerNotes.createNote(trainerC, owner.id, {
        title: 'Bez spojení',
        text: 'Nesmí projít',
      }),
    );
    await rejectsWith(404, trainerNotes.getNote(trainerC, generalNoteA.id));

    // Trainer B cannot attach a note to unshared dogA; handler cannot access trainer notes at all
    await rejectsWith(
      404,
      trainerNotes.createNote(trainerB, owner.id, {
        dogId: dogA.id,
        title: 'Nesdílený pes',
        text: 'Nesmí projít',
      }),
    );
    await rejectsWith(404, trainerNotes.getNotesByClient(owner, owner.id));

    // Unsharing dogA deletes dogA's trainer note, while generalNoteA and connection stay (dogB & archivedDog remain shared)
    assert.equal(
      await dogRepository.endSharing(dogA.id, owner.id, trainerA.id),
      true,
    );
    assert.equal(
      await prisma.trainerNote.findUnique({ where: { id: dogANoteA.id } }),
      null,
    );
    assert.ok(
      await prisma.trainerNote.findUnique({ where: { id: generalNoteA.id } }),
    );

    // Unsharing remaining dogs (dogB + archivedDog) removes ClientConnection and deletes generalNoteA too
    assert.equal(
      await dogRepository.endSharing(dogB.id, owner.id, trainerA.id),
      true,
    );
    assert.equal(
      await dogRepository.endSharing(archivedDog.id, owner.id, trainerA.id),
      true,
    );
    assert.equal(
      await prisma.trainerNote.findUnique({ where: { id: generalNoteA.id } }),
      null,
    );
    assert.equal(
      await prisma.clientConnection.findUnique({
        where: {
          trainerId_clientId: { trainerId: trainerA.id, clientId: owner.id },
        },
      }),
      null,
    );

    // Trainer B's note and connection remain untouched
    assert.ok(await prisma.trainerNote.findUnique({ where: { id: noteB.id } }));
  });
});
