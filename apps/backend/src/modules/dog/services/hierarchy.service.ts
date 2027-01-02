import { TrainerActivityService } from '@/modules/billing/services/trainer-activity.service';
import {
  CreateGoalTrainingData,
  Discipline,
  DisciplineMembership,
  DogPlan,
  GoalTraining,
  TrainingDetail,
  UpdateGoalTrainingData,
} from '@/modules/dog/domain/hierarchy';
import {
  CreatePlanBlockData,
  PlanBlock,
} from '@/modules/dog/domain/plan-block';
import { ScheduledTraining } from '@/modules/dog/domain/scheduled-training';
import { HierarchyRepository } from '@/modules/dog/repositories/hierarchy.repository';
import { DogAccessService } from '@/modules/dog/services/dog-access.service';
import { GoalsService } from '@/modules/dog/services/goals.service';
import { TrainingsService } from '@/modules/dog/services/trainings.service';
import { Identity } from '@/shared/auth/domain/identity';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class HierarchyService {
  constructor(
    private readonly repository: HierarchyRepository,
    private readonly dogAccess: DogAccessService,
    private readonly goals: GoalsService,
    private readonly trainings: TrainingsService,
    private readonly activity: TrainerActivityService,
  ) {}

  listDisciplines(): Promise<Discipline[]> {
    return this.repository.listDisciplines();
  }

  async getPlan(user: Identity, dogId: string): Promise<DogPlan> {
    await this.dogAccess.getAccessibleDog(user, dogId);
    return this.repository.getPlan(dogId);
  }

  async setDiscipline(
    user: Identity,
    dogId: string,
    name: string,
    isArchived = false,
  ): Promise<DisciplineMembership> {
    await this.dogAccess.getOwnedDog(user, dogId);
    return this.repository.setDiscipline(dogId, name.trim(), isArchived);
  }

  async getTraining(user: Identity, id: string): Promise<TrainingDetail> {
    return (await this.getAccessibleTraining(user, id)).training;
  }

  private async getAccessibleTraining(
    user: Identity,
    id: string,
  ): Promise<{ training: TrainingDetail; dogId: string }> {
    const training = await this.repository.getTraining(id);
    if (!training) throw new NotFoundException('Training not found');
    try {
      const goal = await this.goals.getGoal(user, training.goalId);
      return { training, dogId: goal.dogId };
    } catch (error) {
      if (error instanceof NotFoundException)
        throw new NotFoundException('Training not found');
      throw error;
    }
  }

  async createTraining(
    user: Identity,
    goalId: string,
    data: CreateGoalTrainingData,
  ): Promise<GoalTraining> {
    const goal = await this.goals.getGoal(user, goalId);
    const created = await this.repository.createTraining(
      goalId,
      data.title.trim(),
      data.insertAt,
    );
    await this.activity.recordWorkOnDog(user, goal.dogId);
    return created;
  }

  async updateTraining(
    user: Identity,
    id: string,
    data: UpdateGoalTrainingData,
  ): Promise<GoalTraining> {
    const { training, dogId } = await this.getAccessibleTraining(user, id);
    const updated = await this.repository.updateTraining(
      id,
      training.goalId,
      {
        ...data,
        title: data.title?.trim(),
      },
      user.id,
    );
    await this.activity.recordWorkOnDog(user, dogId);
    return updated;
  }

  async reorderTrainings(
    user: Identity,
    goalId: string,
    ids: string[],
  ): Promise<GoalTraining[]> {
    const goal = await this.goals.getGoal(user, goalId);
    const trainings = await this.repository.reorderTrainings(goalId, ids);
    await this.activity.recordWorkOnDog(user, goal.dogId);
    return trainings;
  }

  async createStep(
    user: Identity,
    id: string,
    data: CreatePlanBlockData,
  ): Promise<PlanBlock> {
    const { training, dogId } = await this.getAccessibleTraining(user, id);
    const step = await this.repository.createStep(
      training.goalId,
      id,
      data,
      user.id,
    );
    await this.activity.recordWorkOnDog(user, dogId);
    return step;
  }

  async reorderSteps(
    user: Identity,
    id: string,
    ids: string[],
  ): Promise<PlanBlock[]> {
    const { training, dogId } = await this.getAccessibleTraining(user, id);
    const steps = await this.repository.reorderSteps(
      training.goalId,
      id,
      ids,
      user.id,
    );
    await this.activity.recordWorkOnDog(user, dogId);
    return steps;
  }

  async schedule(
    user: Identity,
    id: string,
    date: string,
  ): Promise<ScheduledTraining> {
    const training = await this.getTraining(user, id);
    return this.trainings.scheduleTraining(
      user,
      training.goalId,
      date,
      new Date(),
      id,
    );
  }
}
