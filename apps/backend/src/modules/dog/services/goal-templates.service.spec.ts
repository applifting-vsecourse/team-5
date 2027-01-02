import { TrainerActivityService } from '@/modules/billing/services/trainer-activity.service';
import { Goal } from '@/modules/dog/domain/goal';
import { GoalTemplateContent } from '@/modules/dog/domain/goal-template-content';
import {
  GoalTemplateRecord,
  GoalTemplateRepository,
} from '@/modules/dog/repositories/goal-template.repository';
import { DogAccessService } from '@/modules/dog/services/dog-access.service';
import { GoalsService } from '@/modules/dog/services/goals.service';
import { Identity } from '@/shared/auth/domain/identity';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { mock, MockProxy } from 'jest-mock-extended';
import { GoalTemplatesService } from './goal-templates.service';

const trainer = { id: 'trainer', role: 'trainer' } as Identity;
const owner = { id: 'owner', role: 'user' } as Identity;
const otherTrainer = { id: 'other', role: 'trainer' } as Identity;

const content: GoalTemplateContent = {
  version: 1,
  principle: 'Klidný příchod.',
  criterion: 'Pes přijde na povel.',
  trainings: [
    {
      id: 'training-1',
      title: 'Základ',
      isArchived: false,
      steps: [
        {
          id: 'step-1',
          title: 'Přivolání',
          durationMinutes: 5,
          instruction: 'Odlož a zavolej.',
          criterion: null,
          subSteps: [],
        },
      ],
    },
  ],
};

const template = (
  overrides: Partial<GoalTemplateRecord> = {},
): GoalTemplateRecord => ({
  id: 'tpl-1',
  title: 'Přivolání – základ',
  disciplineId: 'discipline-agility',
  discipline: 'Agility',
  trainingCount: 1,
  stepCount: 1,
  updatedAt: new Date('2026-12-01T00:00:00Z'),
  content,
  ...overrides,
});

const goal = (overrides: Partial<Goal> = {}): Goal =>
  ({
    id: 'g1',
    dogId: 'd1',
    disciplineId: 'discipline-agility',
    discipline: 'Agility',
    principle: 'Klidný příchod.',
    criterion: 'Pes přijde na povel.',
    title: 'Přivolání',
    status: 'COMPLETED',
    deadline: '2026-12-31',
    ...overrides,
  }) as Goal;

const setup = (): {
  service: GoalTemplatesService;
  goals: MockProxy<GoalsService>;
  dogAccess: MockProxy<DogAccessService>;
  templates: MockProxy<GoalTemplateRepository>;
  activity: MockProxy<TrainerActivityService>;
} => {
  const goals = mock<GoalsService>();
  const dogAccess = mock<DogAccessService>();
  const templates = mock<GoalTemplateRepository>();
  dogAccess.getAccessibleDog.mockResolvedValue({ id: 'd1' } as never);
  goals.getGoal.mockResolvedValue(goal());
  templates.trainingsOf.mockResolvedValue([
    {
      title: 'Základ',
      position: 0,
      isArchived: false,
      steps: [
        {
          id: 's1',
          parentId: null,
          position: 0,
          title: 'Přivolání',
          durationMinutes: 5,
          instruction: 'Odlož a zavolej.',
          criterion: null,
        },
      ],
    },
    {
      title: 'Hotovo',
      position: 1,
      isArchived: true,
      steps: [],
    },
  ]);
  templates.save.mockImplementation(async (data) => ({
    template: template({
      title: data.title,
      content: data.content,
      discipline: data.disciplineName,
    }),
  }));
  templates.findOwned.mockImplementation(async (trainerId, id) =>
    trainerId === 'trainer' && id === 'tpl-1' ? template() : null,
  );
  templates.activeDisciplineNames.mockResolvedValue(['agility']);
  templates.copyOntoDog.mockResolvedValue({
    id: 'g-new',
    title: 'Přivolání – základ',
    deadline: null,
  } as Goal);
  const activity = mock<TrainerActivityService>();
  const service = new GoalTemplatesService(
    goals,
    dogAccess,
    templates,
    activity,
  );
  return { service, goals, dogAccess, templates, activity };
};

describe('GoalTemplatesService', () => {
  it('hides templates from a handler', async () => {
    const { service, templates } = setup();
    await expect(service.listForDog(owner, 'd1')).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    await expect(
      service.saveFromGoal(owner, 'g1', 'Vzor'),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(templates.listForDog).not.toHaveBeenCalled();
    expect(templates.save).not.toHaveBeenCalled();
  });

  it('does not let another trainer read or apply a template', async () => {
    const { service, templates } = setup();
    await expect(
      service.apply(otherTrainer, 'd1', 'tpl-1'),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(templates.copyOntoDog).not.toHaveBeenCalled();
  });

  it('refuses a goal without a discipline', async () => {
    const { service, goals, templates } = setup();
    goals.getGoal.mockResolvedValue(goal({ discipline: 'Obecné' }));
    await expect(
      service.saveFromGoal(trainer, 'g1', 'Vzor'),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(templates.save).not.toHaveBeenCalled();
  });

  it('saves a completed goal without the deadline, archived training or source ids', async () => {
    const { service, templates } = setup();
    const saved = await service.saveFromGoal(
      trainer,
      'g1',
      'Přivolání – základ',
    );
    expect(saved.title).toBe('Přivolání – základ');
    expect(templates.save).toHaveBeenCalledWith(
      expect.objectContaining({
        trainerId: 'trainer',
        disciplineId: 'discipline-agility',
        disciplineName: 'Agility',
        title: 'Přivolání – základ',
        content: expect.objectContaining({
          principle: 'Klidný příchod.',
          criterion: 'Pes přijde na povel.',
          trainings: [expect.objectContaining({ title: 'Základ' })],
        }),
      }),
    );
    const passed = templates.save.mock.calls[0][0];
    expect(JSON.stringify(passed.content)).not.toContain('Hotovo');
    expect(JSON.stringify(passed.content)).not.toContain('2026-12-31');
    expect(JSON.stringify(passed.content)).not.toContain('s1');
  });

  it('reports a title clash so the dialog can offer a replacement', async () => {
    const { service, templates } = setup();
    templates.save.mockResolvedValue({
      clash: { id: 'tpl-1', title: 'Přivolání – základ' },
    });
    await expect(
      service.saveFromGoal(trainer, 'g1', 'přivolání – základ'),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('copies the template onto the dog using the dog’s spelling of the discipline', async () => {
    const { service, templates } = setup();
    await service.apply(trainer, 'd1', 'tpl-1');
    expect(templates.copyOntoDog).toHaveBeenCalledWith({
      dogId: 'd1',
      createdById: 'trainer',
      title: 'Přivolání – základ',
      disciplineName: 'agility',
      content,
    });
  });

  it('rejects a goal whose content exceeds template limits instead of saving unreadable json', async () => {
    const { service, goals, templates } = setup();
    goals.getGoal.mockResolvedValue(goal({ principle: 'x'.repeat(2500) }));
    await expect(
      service.saveFromGoal(trainer, 'g1', 'Vzor'),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(templates.save).not.toHaveBeenCalled();
  });

  it('records plan work on the dog for the tariff when a template is applied (#392)', async () => {
    const { service, activity } = setup();
    await service.apply(trainer, 'd1', 'tpl-1');
    expect(activity.recordWorkOnDog).toHaveBeenCalledWith(trainer, 'd1');
  });

  it('does not copy a template whose discipline the dog does not have', async () => {
    const { service, templates, activity } = setup();
    templates.activeDisciplineNames.mockResolvedValue(['Nosework']);
    await expect(service.apply(trainer, 'd1', 'tpl-1')).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(templates.copyOntoDog).not.toHaveBeenCalled();
    expect(activity.recordWorkOnDog).not.toHaveBeenCalled();
  });

  it('replaces only the template, not goals copied from it', async () => {
    const { service, templates } = setup();
    templates.replaceOwned.mockResolvedValue({
      template: template({ title: 'Nový název', discipline: 'Poslušnost' }),
    });

    await service.update(trainer, 'tpl-1', {
      title: 'Nový název',
      discipline: 'Poslušnost',
      principle: 'Klid.',
      criterion: '',
      trainings: [
        {
          title: 'Krátké',
          steps: [
            {
              title: 'Krok',
              durationMinutes: 4,
              instruction: 'Zavolej.',
              criterion: null,
            },
          ],
        },
      ],
    });

    expect(templates.replaceOwned).toHaveBeenCalledWith(
      expect.objectContaining({
        trainerId: 'trainer',
        templateId: 'tpl-1',
        disciplineName: 'Poslušnost',
        title: 'Nový název',
      }),
    );
    expect(templates.copyOntoDog).not.toHaveBeenCalled();
  });

  it('refuses to file a template under Obecné', async () => {
    const { service, templates } = setup();
    await expect(
      service.update(trainer, 'tpl-1', {
        title: 'Vzor',
        discipline: 'Obecné',
        trainings: [],
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(templates.replaceOwned).not.toHaveBeenCalled();
  });

  it('hides another trainer’s template and a handler’s delete', async () => {
    const { service, templates } = setup();
    await expect(service.getOwn(otherTrainer, 'tpl-1')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    await expect(service.remove(owner, 'tpl-1')).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    templates.deleteOwned.mockResolvedValue(false);
    await expect(service.remove(trainer, 'missing')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
