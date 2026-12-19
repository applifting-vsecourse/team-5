import { TrainerNotesController } from '@/modules/client/controllers/trainer-notes.controller';
import { TrainerNote } from '@/modules/client/domain/trainer-note';
import { TrainerNoteRepository } from '@/modules/client/repositories/trainer-note.repository';
import { TrainerNotesService } from '@/modules/client/services/trainer-notes.service';
import { DogNotesController } from '@/modules/dog/controllers/dog-notes.controller';
import { DogsController } from '@/modules/dog/controllers/dogs.controller';
import { GoalTemplatesController } from '@/modules/dog/controllers/goal-templates.controller';
import { GoalsController } from '@/modules/dog/controllers/goals.controller';
import { Dog } from '@/modules/dog/domain/dog';
import { DogNote } from '@/modules/dog/domain/dog-note';
import { Goal, GoalStatus } from '@/modules/dog/domain/goal';
import { DogNoteRepository } from '@/modules/dog/repositories/dog-note.repository';
import { DogRepository } from '@/modules/dog/repositories/dog.repository';
import { GoalTemplateRepository } from '@/modules/dog/repositories/goal-template.repository';
import { GoalRepository } from '@/modules/dog/repositories/goal.repository';
import { DogAccessService } from '@/modules/dog/services/dog-access.service';
import { DogNotesService } from '@/modules/dog/services/dog-notes.service';
import { DogPhotoService } from '@/modules/dog/services/dog-photo.service';
import { DogsService } from '@/modules/dog/services/dogs.service';
import { GoalTemplatesService } from '@/modules/dog/services/goal-templates.service';
import { GoalsService } from '@/modules/dog/services/goals.service';
import { Identity } from '@/shared/auth/domain/identity';
import { AuthenticatedUserGuard } from '@/shared/auth/guards/authenticated-user.guard';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { mock, MockProxy } from 'jest-mock-extended';

const USERS: Record<string, Identity> = {
  owner: {
    id: 'user-owner',
    name: 'Jan Psovod',
    email: 'owner@test.cz',
    role: 'user',
  },
  stranger: {
    id: 'user-stranger',
    name: 'Eva Cizí',
    email: 'stranger@test.cz',
    role: 'user',
  },
  sharedTrainer: {
    id: 'user-trainer-1',
    name: 'Marek Trenér',
    email: 'trainer1@test.cz',
    role: 'trainer',
  },
  otherTrainer: {
    id: 'user-trainer-2',
    name: 'Lucie Jiná',
    email: 'trainer2@test.cz',
    role: 'trainer',
  },
  unconnectedTrainer: {
    id: 'user-trainer-3',
    name: 'Petr Cizí',
    email: 'trainer3@test.cz',
    role: 'trainer',
  },
};

const NOW = new Date('2026-12-01T10:00:00Z');
const SHARED_DOG_ID = 'dog-shared-1';
const OTHER_TRAINER_DOG_ID = 'dog-shared-2';
const GOAL_ID = 'goal-shared-1';
const DOG_NOTE_ID = 'dnote-owner-1';
const TEMPLATE_ID = 'tpl-trainer-1';
const OTHER_TEMPLATE_ID = 'tpl-trainer-2';
const TRAINER_NOTE_ID = 'tnote-trainer-1';
const GENERAL_TRAINER_NOTE_ID = 'tnote-trainer-1-general';

const DOG: Dog = {
  id: SHARED_DOG_ID,
  name: 'Rex',
  breed: 'Border kolie',
  birthDate: null,
  weightKg: null,
  color: 1,
  photoUrl: null,
  ownerId: USERS.owner.id,
  isArchived: false,
  disciplines: ['Poslušnost'],
  createdAt: NOW,
  updatedAt: NOW,
};

const OTHER_DOG: Dog = {
  ...DOG,
  id: OTHER_TRAINER_DOG_ID,
  name: 'Alík',
  color: 2,
};

const GOAL: Goal = {
  id: GOAL_ID,
  dogId: SHARED_DOG_ID,
  createdById: USERS.sharedTrainer.id,
  createdBy: { id: USERS.sharedTrainer.id, name: 'Marek Trenér' },
  title: 'Přivolání',
  discipline: 'Poslušnost',
  disciplineId: 'disc-1',
  deadline: null,
  criterion: 'Přiběhne do 3 s',
  principle: 'Odměňuj u nohy',
  status: GoalStatus.ACTIVE,
  order: 0,
  createdAt: NOW,
  updatedAt: NOW,
};

const DOG_NOTE: DogNote = {
  id: DOG_NOTE_ID,
  dogId: SHARED_DOG_ID,
  date: new Date('2026-12-01'),
  title: 'Soukromý deník',
  text: 'Jen pro psovoda',
  createdAt: NOW,
  updatedAt: NOW,
};

const TEMPLATE_RECORD = {
  id: TEMPLATE_ID,
  title: 'Přivolání vzor',
  disciplineId: 'disc-1',
  discipline: 'Poslušnost',
  trainingCount: 1,
  stepCount: 1,
  updatedAt: NOW,
  content: {
    version: 1 as const,
    principle: 'Odměňuj u nohy',
    criterion: 'Přiběhne do 3 s',
    trainings: [
      {
        id: 'tr-1',
        title: 'Lekce 1',
        isArchived: false,
        steps: [
          {
            id: 'st-1',
            title: 'Krok 1',
            durationMinutes: 5,
            instruction: 'Na 5 m',
            criterion: 'Bez váhání',
            subSteps: [],
          },
        ],
      },
    ],
  },
};

const TRAINER_NOTE: TrainerNote = {
  id: TRAINER_NOTE_ID,
  trainerId: USERS.sharedTrainer.id,
  clientId: USERS.owner.id,
  dogId: SHARED_DOG_ID,
  dog: { id: SHARED_DOG_ID, name: 'Rex', color: 1 },
  date: new Date('2026-12-01'),
  title: 'Poznámka z lekce',
  text: 'Soustředěný v parku',
  isPinned: false,
  createdAt: NOW,
  updatedAt: NOW,
};

const GENERAL_TRAINER_NOTE: TrainerNote = {
  ...TRAINER_NOTE,
  id: GENERAL_TRAINER_NOTE_ID,
  dogId: null,
  dog: null,
  title: 'Obecná poznámka',
};

// Runs the real Nest HTTP pipeline (routing, guard, DTO validation, controllers
// and services) on a listening server. Repositories are mocked, so this covers
// the access rules in guards and services; the same rules against real SQL are
// in test/*.postgres.test.mjs.
describe('Cross-user HTTP access control (#363)', () => {
  jest.setTimeout(15_000);

  let app: INestApplication;
  let baseUrl: string;
  let dogRepo: MockProxy<DogRepository>;
  let goalRepo: MockProxy<GoalRepository>;
  let dogNoteRepo: MockProxy<DogNoteRepository>;
  let templateRepo: MockProxy<GoalTemplateRepository>;
  let trainerNoteRepo: MockProxy<TrainerNoteRepository>;

  const accessibleDogFor = (userId: string, dogId: string): Dog | null => {
    if (
      dogId === SHARED_DOG_ID &&
      (userId === USERS.owner.id || userId === USERS.sharedTrainer.id)
    ) {
      return DOG;
    }
    if (
      dogId === OTHER_TRAINER_DOG_ID &&
      (userId === USERS.owner.id || userId === USERS.otherTrainer.id)
    ) {
      return OTHER_DOG;
    }
    return null;
  };

  beforeAll(async () => {
    dogRepo = mock<DogRepository>();
    dogRepo.getDogByIdWithAccess.mockImplementation(async (dogId, userId) =>
      accessibleDogFor(userId, dogId),
    );
    dogRepo.getPhotoWithAccess.mockImplementation(async (dogId, userId) =>
      accessibleDogFor(userId, dogId)
        ? { data: Buffer.from('webp'), mimeType: 'image/webp', etag: 'abc' }
        : null,
    );
    dogRepo.createDog.mockResolvedValue(DOG);
    dogRepo.updateDog.mockResolvedValue(DOG);
    dogRepo.setArchived.mockResolvedValue(DOG);
    dogRepo.endSharing.mockResolvedValue(true);
    dogRepo.removePhoto.mockImplementation(async (dogId, ownerId) =>
      dogId === SHARED_DOG_ID && ownerId === USERS.owner.id ? DOG : null,
    );

    goalRepo = mock<GoalRepository>();
    goalRepo.getGoalsByDogId.mockResolvedValue([GOAL]);
    goalRepo.getGoalById.mockImplementation(async (goalId) =>
      goalId === GOAL_ID ? GOAL : null,
    );

    dogNoteRepo = mock<DogNoteRepository>();
    dogNoteRepo.getNotesByDogId.mockResolvedValue([DOG_NOTE]);
    dogNoteRepo.getNoteById.mockImplementation(async (noteId) =>
      noteId === DOG_NOTE_ID ? DOG_NOTE : null,
    );
    dogNoteRepo.createNote.mockResolvedValue(DOG_NOTE);
    dogNoteRepo.updateNote.mockResolvedValue(DOG_NOTE);
    dogNoteRepo.deleteNote.mockResolvedValue(DOG_NOTE);

    templateRepo = mock<GoalTemplateRepository>();
    templateRepo.listForTrainer.mockImplementation(async (trainerId) =>
      trainerId === USERS.sharedTrainer.id ? [TEMPLATE_RECORD] : [],
    );
    templateRepo.findOwned.mockImplementation(async (trainerId, templateId) => {
      if (trainerId === USERS.sharedTrainer.id && templateId === TEMPLATE_ID) {
        return TEMPLATE_RECORD;
      }
      if (
        trainerId === USERS.otherTrainer.id &&
        templateId === OTHER_TEMPLATE_ID
      ) {
        return { ...TEMPLATE_RECORD, id: OTHER_TEMPLATE_ID };
      }
      return null;
    });
    templateRepo.deleteOwned.mockImplementation(
      async (trainerId, templateId) =>
        trainerId === USERS.sharedTrainer.id && templateId === TEMPLATE_ID,
    );
    templateRepo.activeDisciplineNames.mockResolvedValue(['Poslušnost']);
    templateRepo.listForDog.mockImplementation(async (trainerId) =>
      trainerId === USERS.sharedTrainer.id ? [TEMPLATE_RECORD] : [],
    );
    templateRepo.trainingsOf.mockResolvedValue([]);
    templateRepo.save.mockResolvedValue({ template: TEMPLATE_RECORD });
    templateRepo.replaceOwned.mockResolvedValue({ template: TEMPLATE_RECORD });
    templateRepo.copyOntoDog.mockResolvedValue(GOAL);

    trainerNoteRepo = mock<TrainerNoteRepository>();
    // Both sharedTrainer AND otherTrainer are connected to owner (multi-trainer client),
    // while unconnectedTrainer is not connected at all.
    trainerNoteRepo.hasActiveClientConnection.mockImplementation(
      async (trainerId, clientId) =>
        clientId === USERS.owner.id &&
        (trainerId === USERS.sharedTrainer.id ||
          trainerId === USERS.otherTrainer.id),
    );
    trainerNoteRepo.hasActiveDogShareForClient.mockImplementation(
      async (trainerId, clientId, dogId) =>
        clientId === USERS.owner.id &&
        ((trainerId === USERS.sharedTrainer.id && dogId === SHARED_DOG_ID) ||
          (trainerId === USERS.otherTrainer.id &&
            dogId === OTHER_TRAINER_DOG_ID)),
    );
    trainerNoteRepo.getNotesByClient.mockImplementation(
      async (trainerId, clientId) =>
        trainerId === USERS.sharedTrainer.id && clientId === USERS.owner.id
          ? [TRAINER_NOTE]
          : [],
    );
    trainerNoteRepo.getNoteById.mockImplementation(async (id) => {
      if (id === TRAINER_NOTE_ID) return TRAINER_NOTE;
      if (id === GENERAL_TRAINER_NOTE_ID) return GENERAL_TRAINER_NOTE;
      return null;
    });
    trainerNoteRepo.createNote.mockResolvedValue(TRAINER_NOTE);
    trainerNoteRepo.updateNote.mockResolvedValue(TRAINER_NOTE);
    trainerNoteRepo.deleteNote.mockResolvedValue(TRAINER_NOTE);

    const fakeBetterAuth = {
      api: {
        getSession: async ({
          headers,
        }: {
          headers: Headers;
        }): Promise<{ user: Identity } | null> => {
          const key = headers.get('x-test-user');
          if (!key || !USERS[key]) return null;
          return { user: USERS[key] };
        },
      },
    };

    const moduleRef = await Test.createTestingModule({
      controllers: [
        DogsController,
        GoalsController,
        DogNotesController,
        GoalTemplatesController,
        TrainerNotesController,
      ],
      providers: [
        { provide: 'BetterAuth', useValue: fakeBetterAuth },
        AuthenticatedUserGuard,
        DogAccessService,
        DogsService,
        GoalsService,
        DogNotesService,
        GoalTemplatesService,
        TrainerNotesService,
        { provide: DogRepository, useValue: dogRepo },
        { provide: DogPhotoService, useValue: mock<DogPhotoService>() },
        { provide: GoalRepository, useValue: goalRepo },
        { provide: DogNoteRepository, useValue: dogNoteRepo },
        { provide: GoalTemplateRepository, useValue: templateRepo },
        { provide: TrainerNoteRepository, useValue: trainerNoteRepo },
      ],
    }).compile();

    app = moduleRef.createNestApplication({ logger: false });
    app.setGlobalPrefix('api');
    await app.listen(0, '127.0.0.1');
    const address = app.getHttpServer().address();
    const port = typeof address === 'object' && address ? address.port : 0;
    baseUrl = `http://127.0.0.1:${port}`;
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterAll(async () => {
    await app?.close();
  });

  const apiFetch = (
    path: string,
    options: {
      as?: keyof typeof USERS;
      method?: string;
      json?: unknown;
    } = {},
  ): Promise<Response> =>
    fetch(`${baseUrl}/api/${path}`, {
      method: options.method ?? 'GET',
      headers: {
        ...(options.as ? { 'x-test-user': options.as } : {}),
        ...(options.json ? { 'Content-Type': 'application/json' } : {}),
      },
      body: options.json ? JSON.stringify(options.json) : undefined,
    });

  it('rejects unauthenticated requests with 401 across protected endpoints', async () => {
    const endpoints = [
      `dogs/${SHARED_DOG_ID}`,
      `dogs/${SHARED_DOG_ID}/photo`,
      `dogs/${SHARED_DOG_ID}/goals`,
      `goals/${GOAL_ID}`,
      `dogs/${SHARED_DOG_ID}/notes`,
      `notes/${DOG_NOTE_ID}`,
      `goal-templates`,
      `goal-templates/${TEMPLATE_ID}`,
      `clients/${USERS.owner.id}/notes`,
      `trainer-notes/${TRAINER_NOTE_ID}`,
    ];
    for (const path of endpoints) {
      const res = await apiFetch(path);
      expect(res.status).toBe(401);
    }
  });

  it('blocks strangers and unshared trainers from foreign dogs, photos, goals, and notes without leaking resource or parent IDs', async () => {
    for (const actor of ['stranger', 'otherTrainer'] as const) {
      const dogRes = await apiFetch(`dogs/${SHARED_DOG_ID}`, { as: actor });
      expect(dogRes.status).toBe(404);
      const dogBody = await dogRes.text();
      expect(dogBody).not.toContain(DOG.name);
      expect(dogBody).not.toContain(USERS.owner.id);
      expect(dogBody).not.toContain(USERS.owner.email);

      // Existing foreign dog and nonexistent dog both return 404 (anti-enumeration)
      expect(
        (await apiFetch('dogs/nonexistent-dog-id', { as: actor })).status,
      ).toBe(404);

      expect(
        (await apiFetch(`dogs/${SHARED_DOG_ID}/photo`, { as: actor })).status,
      ).toBe(404);
      expect(
        (await apiFetch(`dogs/${SHARED_DOG_ID}/goals`, { as: actor })).status,
      ).toBe(404);

      // Child resources must not leak parent dogId or dog name and must match nonexistent 404
      const goalRes = await apiFetch(`goals/${GOAL_ID}`, { as: actor });
      expect(goalRes.status).toBe(404);
      const goalBody = await goalRes.text();
      expect(goalBody).not.toContain(SHARED_DOG_ID);
      expect(goalBody).not.toContain(DOG.name);
      expect(
        (await apiFetch('goals/nonexistent-goal-id', { as: actor })).status,
      ).toBe(404);

      const noteRes = await apiFetch(`notes/${DOG_NOTE_ID}`, { as: actor });
      expect(noteRes.status).toBe(404);
      const noteBody = await noteRes.text();
      expect(noteBody).not.toContain(SHARED_DOG_ID);
      expect(noteBody).not.toContain(DOG_NOTE.title);

      expect(
        (await apiFetch(`dogs/${SHARED_DOG_ID}/notes`, { as: actor })).status,
      ).toBe(404);
      expect(
        (
          await apiFetch(`notes/${DOG_NOTE_ID}`, {
            as: actor,
            method: 'DELETE',
          })
        ).status,
      ).toBe(404);
    }

    expect(dogNoteRepo.deleteNote).not.toHaveBeenCalled();
  });

  it('allows shared trainer to read dog/photo/goals but rejects owner-only dog & diary actions with 403', async () => {
    const dogRes = await apiFetch(`dogs/${SHARED_DOG_ID}`, {
      as: 'sharedTrainer',
    });
    expect(dogRes.status).toBe(200);
    expect(await dogRes.json()).toMatchObject({
      id: SHARED_DOG_ID,
      name: DOG.name,
    });

    expect(
      (await apiFetch(`dogs/${SHARED_DOG_ID}/photo`, { as: 'sharedTrainer' }))
        .status,
    ).toBe(200);

    const goalsRes = await apiFetch(`dogs/${SHARED_DOG_ID}/goals`, {
      as: 'sharedTrainer',
    });
    expect(goalsRes.status).toBe(200);
    expect(await goalsRes.json()).toEqual([
      expect.objectContaining({ id: GOAL_ID, title: GOAL.title }),
    ]);

    // Trainers cannot create dogs or mutate/archive/restore/unshare/delete photo on a client's dog
    expect(
      (
        await apiFetch('dogs', {
          as: 'sharedTrainer',
          method: 'POST',
          json: { name: 'Cizí pes', color: 1 },
        })
      ).status,
    ).toBe(403);
    expect(
      (
        await apiFetch(`dogs/${SHARED_DOG_ID}`, {
          as: 'sharedTrainer',
          method: 'PATCH',
          json: { name: 'Hacked' },
        })
      ).status,
    ).toBe(403);
    expect(
      (
        await apiFetch(`dogs/${SHARED_DOG_ID}/archive`, {
          as: 'sharedTrainer',
          method: 'POST',
        })
      ).status,
    ).toBe(403);
    expect(
      (
        await apiFetch(`dogs/${SHARED_DOG_ID}/restore`, {
          as: 'sharedTrainer',
          method: 'POST',
        })
      ).status,
    ).toBe(403);
    expect(
      (
        await apiFetch(
          `dogs/${SHARED_DOG_ID}/trainers/${USERS.sharedTrainer.id}`,
          {
            as: 'sharedTrainer',
            method: 'DELETE',
          },
        )
      ).status,
    ).toBe(403);
    // deletePhoto filters by ownerId in the repository, returning 404 to non-owners
    expect(
      (
        await apiFetch(`dogs/${SHARED_DOG_ID}/photo`, {
          as: 'sharedTrainer',
          method: 'DELETE',
        })
      ).status,
    ).toBe(404);

    // Private owner diary stays strictly owner-only (403 for shared trainer)
    expect(
      (await apiFetch(`dogs/${SHARED_DOG_ID}/notes`, { as: 'sharedTrainer' }))
        .status,
    ).toBe(403);
    expect(
      (
        await apiFetch(`dogs/${SHARED_DOG_ID}/notes`, {
          as: 'sharedTrainer',
          method: 'POST',
          json: { date: '2026-12-01', title: 'Pokus', text: 'Obsah' },
        })
      ).status,
    ).toBe(403);
    expect(
      (await apiFetch(`notes/${DOG_NOTE_ID}`, { as: 'sharedTrainer' })).status,
    ).toBe(403);
    expect(
      (
        await apiFetch(`notes/${DOG_NOTE_ID}`, {
          as: 'sharedTrainer',
          method: 'PATCH',
          json: { title: 'Přepis' },
        })
      ).status,
    ).toBe(403);
    expect(
      (
        await apiFetch(`notes/${DOG_NOTE_ID}`, {
          as: 'sharedTrainer',
          method: 'DELETE',
        })
      ).status,
    ).toBe(403);

    expect(dogRepo.createDog).not.toHaveBeenCalled();
    expect(dogRepo.updateDog).not.toHaveBeenCalled();
    expect(dogRepo.setArchived).not.toHaveBeenCalled();
    expect(dogRepo.endSharing).not.toHaveBeenCalled();
    expect(dogRepo.removePhoto).toHaveBeenCalledWith(
      SHARED_DOG_ID,
      USERS.sharedTrainer.id,
    );
    expect(dogNoteRepo.createNote).not.toHaveBeenCalled();
    expect(dogNoteRepo.updateNote).not.toHaveBeenCalled();
    expect(dogNoteRepo.deleteNote).not.toHaveBeenCalled();
  });

  it('enforces trainer isolation on all GoalTemplates endpoints', async () => {
    const validUpdateDraft = {
      title: 'Upravený vzor',
      discipline: 'Poslušnost',
      trainings: [],
    };

    // Non-trainer gets 403 across every GoalTemplates endpoint
    expect((await apiFetch('goal-templates', { as: 'owner' })).status).toBe(
      403,
    );
    expect(
      (await apiFetch(`dogs/${SHARED_DOG_ID}/goal-templates`, { as: 'owner' }))
        .status,
    ).toBe(403);
    expect(
      (await apiFetch(`goal-templates/${TEMPLATE_ID}`, { as: 'owner' })).status,
    ).toBe(403);
    expect(
      (
        await apiFetch(`goal-templates/${TEMPLATE_ID}`, {
          as: 'owner',
          method: 'PATCH',
          json: validUpdateDraft,
        })
      ).status,
    ).toBe(403);
    expect(
      (
        await apiFetch(`goals/${GOAL_ID}/template`, {
          as: 'owner',
          method: 'POST',
          json: { title: 'Ukradený vzor' },
        })
      ).status,
    ).toBe(403);
    expect(
      (
        await apiFetch(`dogs/${SHARED_DOG_ID}/goals/from-template`, {
          as: 'owner',
          method: 'POST',
          json: { templateId: TEMPLATE_ID },
        })
      ).status,
    ).toBe(403);

    // Owning trainer can read, list for shared dog, and apply own template
    const getRes = await apiFetch(`goal-templates/${TEMPLATE_ID}`, {
      as: 'sharedTrainer',
    });
    expect(getRes.status).toBe(200);
    expect(await getRes.json()).toMatchObject({
      id: TEMPLATE_ID,
      title: TEMPLATE_RECORD.title,
    });

    const dogTplRes = await apiFetch(`dogs/${SHARED_DOG_ID}/goal-templates`, {
      as: 'sharedTrainer',
    });
    expect(dogTplRes.status).toBe(200);
    expect(await dogTplRes.json()).toEqual([
      expect.objectContaining({ id: TEMPLATE_ID }),
    ]);

    const applyRes = await apiFetch(
      `dogs/${SHARED_DOG_ID}/goals/from-template`,
      {
        as: 'sharedTrainer',
        method: 'POST',
        json: { templateId: TEMPLATE_ID },
      },
    );
    expect(applyRes.status).toBe(201);
    expect(await applyRes.json()).toMatchObject({
      id: GOAL_ID,
      title: GOAL.title,
    });
    jest.clearAllMocks();

    // Another trainer sees empty list and cannot read, update, delete, save from foreign goal,
    // or apply sharedTrainer's template even onto a dog otherTrainer DOES share
    const otherListRes = await apiFetch('goal-templates', {
      as: 'otherTrainer',
    });
    expect(otherListRes.status).toBe(200);
    expect(await otherListRes.json()).toEqual([]);

    expect(
      (
        await apiFetch(`dogs/${SHARED_DOG_ID}/goal-templates`, {
          as: 'otherTrainer',
        })
      ).status,
    ).toBe(404);
    expect(
      (await apiFetch(`goal-templates/${TEMPLATE_ID}`, { as: 'otherTrainer' }))
        .status,
    ).toBe(404);
    expect(
      (
        await apiFetch(`goal-templates/${TEMPLATE_ID}`, {
          as: 'otherTrainer',
          method: 'PATCH',
          json: validUpdateDraft,
        })
      ).status,
    ).toBe(404);
    expect(
      (
        await apiFetch(`goal-templates/${TEMPLATE_ID}`, {
          as: 'otherTrainer',
          method: 'DELETE',
        })
      ).status,
    ).toBe(404);
    expect(
      (
        await apiFetch(`goals/${GOAL_ID}/template`, {
          as: 'otherTrainer',
          method: 'POST',
          json: { title: 'Kopie cizího cíle' },
        })
      ).status,
    ).toBe(404);
    expect(
      (
        await apiFetch(`dogs/${OTHER_TRAINER_DOG_ID}/goals/from-template`, {
          as: 'otherTrainer',
          method: 'POST',
          json: { templateId: TEMPLATE_ID },
        })
      ).status,
    ).toBe(404);
    // Even an own template cannot be applied onto a dog not shared with the trainer
    expect(
      (
        await apiFetch(`dogs/${SHARED_DOG_ID}/goals/from-template`, {
          as: 'otherTrainer',
          method: 'POST',
          json: { templateId: OTHER_TEMPLATE_ID },
        })
      ).status,
    ).toBe(404);

    expect(templateRepo.replaceOwned).not.toHaveBeenCalled();
    expect(templateRepo.save).not.toHaveBeenCalled();
    expect(templateRepo.copyOntoDog).not.toHaveBeenCalled();
  });

  it('enforces trainer privacy across connected trainers and unshared dogs on TrainerNotes endpoints', async () => {
    const validNoteBody = {
      dogId: SHARED_DOG_ID,
      date: '2026-12-01',
      title: 'Poznámka',
      text: 'Text poznámky',
    };

    // Handler/client cannot see or manage trainer private notes
    expect(
      (await apiFetch(`clients/${USERS.owner.id}/notes`, { as: 'owner' }))
        .status,
    ).toBe(404);
    expect(
      (
        await apiFetch(`clients/${USERS.owner.id}/notes`, {
          as: 'owner',
          method: 'POST',
          json: validNoteBody,
        })
      ).status,
    ).toBe(404);
    expect(
      (await apiFetch(`trainer-notes/${TRAINER_NOTE_ID}`, { as: 'owner' }))
        .status,
    ).toBe(404);
    expect(
      (
        await apiFetch(`trainer-notes/${TRAINER_NOTE_ID}`, {
          as: 'owner',
          method: 'PATCH',
          json: { title: 'Přepis' },
        })
      ).status,
    ).toBe(404);

    // Unconnected trainer cannot list or create notes for this client
    expect(
      (
        await apiFetch(`clients/${USERS.owner.id}/notes`, {
          as: 'unconnectedTrainer',
        })
      ).status,
    ).toBe(404);
    expect(
      (
        await apiFetch(`clients/${USERS.owner.id}/notes`, {
          as: 'unconnectedTrainer',
          method: 'POST',
          json: { title: 'Cizí', text: 'Obsah' },
        })
      ).status,
    ).toBe(404);

    // Second trainer connected to the SAME client cannot read, update, or delete Trainer 1's note
    const otherNotesRes = await apiFetch(`clients/${USERS.owner.id}/notes`, {
      as: 'otherTrainer',
    });
    expect(otherNotesRes.status).toBe(200);
    expect(await otherNotesRes.json()).toEqual([]);

    expect(
      (
        await apiFetch(`trainer-notes/${TRAINER_NOTE_ID}`, {
          as: 'otherTrainer',
        })
      ).status,
    ).toBe(404);
    expect(
      (
        await apiFetch(`trainer-notes/${TRAINER_NOTE_ID}`, {
          as: 'otherTrainer',
          method: 'PATCH',
          json: { title: 'Cizí úprava' },
        })
      ).status,
    ).toBe(404);
    expect(
      (
        await apiFetch(`trainer-notes/${TRAINER_NOTE_ID}`, {
          as: 'otherTrainer',
          method: 'DELETE',
        })
      ).status,
    ).toBe(404);

    // A general note (no dog) of Trainer 1 is protected only by the author check:
    // otherTrainer is connected to the same client
    for (const method of ['GET', 'PATCH', 'DELETE']) {
      expect(
        (
          await apiFetch(`trainer-notes/${GENERAL_TRAINER_NOTE_ID}`, {
            as: 'otherTrainer',
            method,
            json: method === 'PATCH' ? { title: 'Cizí úprava' } : undefined,
          })
        ).status,
      ).toBe(404);
    }

    // Connected sharedTrainer cannot filter, create, or re-attach a note to an unshared dog of that client
    expect(
      (
        await apiFetch(
          `clients/${USERS.owner.id}/notes?dogId=${OTHER_TRAINER_DOG_ID}`,
          { as: 'sharedTrainer' },
        )
      ).status,
    ).toBe(404);
    expect(
      (
        await apiFetch(`clients/${USERS.owner.id}/notes`, {
          as: 'sharedTrainer',
          method: 'POST',
          json: { ...validNoteBody, dogId: OTHER_TRAINER_DOG_ID },
        })
      ).status,
    ).toBe(404);
    expect(
      (
        await apiFetch(`trainer-notes/${TRAINER_NOTE_ID}`, {
          as: 'sharedTrainer',
          method: 'PATCH',
          json: { dogId: OTHER_TRAINER_DOG_ID },
        })
      ).status,
    ).toBe(404);

    expect(trainerNoteRepo.createNote).not.toHaveBeenCalled();
    expect(trainerNoteRepo.updateNote).not.toHaveBeenCalled();
    expect(trainerNoteRepo.deleteNote).not.toHaveBeenCalled();

    // Connected sharedTrainer can read and create notes for shared dog; invalid payloads fail DTO validation with 400
    const listRes = await apiFetch(`clients/${USERS.owner.id}/notes`, {
      as: 'sharedTrainer',
    });
    expect(listRes.status).toBe(200);
    expect(await listRes.json()).toEqual([
      expect.objectContaining({
        id: TRAINER_NOTE_ID,
        title: TRAINER_NOTE.title,
      }),
    ]);

    const createRes = await apiFetch(`clients/${USERS.owner.id}/notes`, {
      as: 'sharedTrainer',
      method: 'POST',
      json: validNoteBody,
    });
    expect(createRes.status).toBe(201);
    expect(await createRes.json()).toMatchObject({ id: TRAINER_NOTE_ID });

    expect(
      (
        await apiFetch(`clients/${USERS.owner.id}/notes`, {
          as: 'sharedTrainer',
          method: 'POST',
          json: { title: '', unknownField: true },
        })
      ).status,
    ).toBe(400);
  });
});
