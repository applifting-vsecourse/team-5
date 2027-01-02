import { TrainerActivityService } from '@/modules/billing/services/trainer-activity.service';
import { Goal } from '@/modules/dog/domain/goal';
import {
  GoalTemplateContent,
  isGeneralDiscipline,
  matchingDisciplineName,
  parseGoalTemplateContent,
  sameDisciplineName,
  snapshotTrainings,
} from '@/modules/dog/domain/goal-template-content';
import {
  GoalTemplateRecord,
  GoalTemplateRepository,
  GoalTemplateSummary,
} from '@/modules/dog/repositories/goal-template.repository';
import { DogAccessService } from '@/modules/dog/services/dog-access.service';
import { GoalsService } from '@/modules/dog/services/goals.service';
import { Identity } from '@/shared/auth/domain/identity';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ZodError } from 'zod';

@Injectable()
export class GoalTemplatesService {
  constructor(
    private readonly goals: GoalsService,
    private readonly dogAccess: DogAccessService,
    private readonly templates: GoalTemplateRepository,
    private readonly activity: TrainerActivityService,
  ) {}

  async listOwn(
    user: Identity,
    discipline?: string,
  ): Promise<GoalTemplateSummary[]> {
    this.assertTrainer(user);
    return this.templates.listForTrainer(user.id, discipline);
  }

  async listForDog(
    user: Identity,
    dogId: string,
  ): Promise<GoalTemplateSummary[]> {
    this.assertTrainer(user);
    await this.dogAccess.getAccessibleDog(user, dogId);
    const names = await this.templates.activeDisciplineNames(dogId);
    return this.templates.listForDog(user.id, names);
  }

  async saveFromGoal(
    user: Identity,
    goalId: string,
    title: string,
    replaceTemplateId?: string,
  ): Promise<GoalTemplateRecord> {
    this.assertTrainer(user);
    const goal = await this.goals.getGoal(user, goalId);
    if (isGeneralDiscipline(goal.discipline) || !goal.discipline) {
      throw new BadRequestException(
        'A goal without a discipline cannot be saved as a template',
      );
    }
    if (replaceTemplateId) {
      const existing = await this.templates.findOwned(
        user.id,
        replaceTemplateId,
      );
      if (!existing) throw new NotFoundException('Goal template not found');
      if (!sameDisciplineName(existing.discipline, goal.discipline)) {
        throw new BadRequestException(
          'Choose a template from the same discipline',
        );
      }
    }

    let content: ReturnType<typeof snapshotTrainings>;
    try {
      content = snapshotTrainings(
        goal.principle,
        goal.criterion,
        await this.templates.trainingsOf(goalId),
      );
    } catch (error) {
      if (error instanceof ZodError) {
        throw new BadRequestException(
          'Obsah cíle překračuje povolené limity vzoru.',
        );
      }
      throw error;
    }
    const saved = await this.templates.save({
      trainerId: user.id,
      disciplineId: goal.disciplineId,
      disciplineName: goal.discipline,
      title,
      content,
      replaceTemplateId,
    });
    if ('clash' in saved) {
      throw new ConflictException({
        message:
          'A template with this title already exists for this discipline',
        templateId: saved.clash.id,
        title: saved.clash.title,
      });
    }
    return saved.template;
  }

  async getOwn(
    user: Identity,
    templateId: string,
  ): Promise<GoalTemplateRecord> {
    this.assertTrainer(user);
    const template = await this.templates.findOwned(user.id, templateId);
    if (!template) throw new NotFoundException('Goal template not found');
    return template;
  }

  // Replaces the snapshot only. Goals already copied from it stay as they are.
  async update(
    user: Identity,
    templateId: string,
    input: TemplateDraft,
  ): Promise<GoalTemplateRecord> {
    this.assertTrainer(user);
    if (isGeneralDiscipline(input.discipline)) {
      throw new BadRequestException(
        'A template needs a discipline other than Obecné',
      );
    }
    const owned = await this.templates.findOwned(user.id, templateId);
    if (!owned) throw new NotFoundException('Goal template not found');
    const saved = await this.templates.replaceOwned({
      trainerId: user.id,
      templateId,
      disciplineName: input.discipline.trim(),
      title: input.title.trim(),
      content: draftContent(input),
    });
    if ('clash' in saved) {
      throw new ConflictException({
        message:
          'A template with this title already exists for this discipline',
        templateId: saved.clash.id,
        title: saved.clash.title,
      });
    }
    return saved.template;
  }

  async remove(user: Identity, templateId: string): Promise<void> {
    this.assertTrainer(user);
    const removed = await this.templates.deleteOwned(user.id, templateId);
    if (!removed) throw new NotFoundException('Goal template not found');
  }

  async apply(
    user: Identity,
    dogId: string,
    templateId: string,
  ): Promise<Goal> {
    this.assertTrainer(user);
    await this.dogAccess.getAccessibleDog(user, dogId);
    const template = await this.templates.findOwned(user.id, templateId);
    if (!template) throw new NotFoundException('Goal template not found');
    const disciplineName = matchingDisciplineName(
      template.discipline,
      await this.templates.activeDisciplineNames(dogId),
    );
    if (!disciplineName) {
      throw new BadRequestException(
        'This dog has no active discipline matching the template',
      );
    }
    const goal = await this.templates.copyOntoDog({
      dogId,
      createdById: user.id,
      title: template.title,
      disciplineName,
      content: template.content,
    });
    await this.activity.recordWorkOnDog(user, dogId);
    return goal;
  }

  private assertTrainer(user: Identity): void {
    if (user.role !== 'trainer') {
      throw new ForbiddenException('Only a trainer can use goal templates');
    }
  }
}

export type TemplateDraft = {
  title: string;
  discipline: string;
  principle?: string | null;
  criterion?: string | null;
  trainings: {
    id?: string;
    title: string;
    isArchived?: boolean;
    steps: TemplateDraftStep[];
  }[];
};

type TemplateDraftStep = {
  id?: string;
  title: string;
  durationMinutes: number;
  instruction?: string | null;
  criterion?: string | null;
  subSteps?: Omit<TemplateDraftStep, 'subSteps'>[];
};

function blankToNull(value: string | null | undefined): string | null {
  const trimmed = value?.trim() ?? '';
  return trimmed.length > 0 ? trimmed : null;
}

function draftContent(input: TemplateDraft): GoalTemplateContent {
  try {
    return parseGoalTemplateContent({
      version: 1,
      principle: blankToNull(input.principle),
      criterion: blankToNull(input.criterion),
      trainings: input.trainings.map((training) => ({
        ...(training.id ? { id: training.id } : {}),
        title: training.title,
        isArchived: training.isArchived ?? false,
        steps: training.steps.map((step) => ({
          ...(step.id ? { id: step.id } : {}),
          title: step.title,
          durationMinutes: step.durationMinutes,
          instruction: blankToNull(step.instruction),
          criterion: blankToNull(step.criterion),
          subSteps: (step.subSteps ?? []).map((subStep) => ({
            ...(subStep.id ? { id: subStep.id } : {}),
            title: subStep.title,
            durationMinutes: subStep.durationMinutes,
            instruction: blankToNull(subStep.instruction),
            criterion: blankToNull(subStep.criterion),
          })),
        })),
      })),
    });
  } catch (error) {
    if (error instanceof ZodError) {
      throw new BadRequestException('Obsah vzoru není platný.');
    }
    throw error;
  }
}
