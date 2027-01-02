import { TrainerActivityService } from '@/modules/billing/services/trainer-activity.service';
import { HierarchyRepository } from '@/modules/dog/repositories/hierarchy.repository';
import { DogAccessService } from '@/modules/dog/services/dog-access.service';
import { GoalsService } from '@/modules/dog/services/goals.service';
import { TrainingsService } from '@/modules/dog/services/trainings.service';
import { Identity } from '@/shared/auth/domain/identity';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { mock, MockProxy } from 'jest-mock-extended';
import { HierarchyService } from './hierarchy.service';

function setup(): {
  service: HierarchyService;
  repository: MockProxy<HierarchyRepository>;
  access: MockProxy<DogAccessService>;
  goals: MockProxy<GoalsService>;
  trainings: MockProxy<TrainingsService>;
  activity: MockProxy<TrainerActivityService>;
} {
  const repository = mock<HierarchyRepository>();
  const access = mock<DogAccessService>();
  const goals = mock<GoalsService>();
  const trainings = mock<TrainingsService>();
  // Reaching a goal means it exists; tests of a revoked share override this.
  goals.getGoal.mockResolvedValue({ id: 'g1', dogId: 'd1' } as never);
  const activity = mock<TrainerActivityService>();
  const service = new HierarchyService(
    repository,
    access,
    goals,
    trainings,
    activity,
  );
  return { repository, access, goals, trainings, activity, service };
}
const user = { id: 'u1' } as Identity;
const training = {
  id: 't1',
  goalId: 'g1',
  title: 'Pozice',
  position: 0,
  isArchived: false,
  steps: [],
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe('hierarchy access and scheduling', () => {
  it('does not read a foreign dog’s plan', async () => {
    const { service, access, repository } = setup();
    access.getAccessibleDog.mockRejectedValue(new NotFoundException());
    await expect(service.getPlan(user, 'foreign')).rejects.toThrow(
      NotFoundException,
    );
    expect(repository.getPlan).not.toHaveBeenCalled();
  });

  it('hides the goal and dog IDs when a training is inaccessible', async () => {
    const { service, repository, goals } = setup();
    repository.getTraining.mockResolvedValue(training);
    goals.getGoal.mockRejectedValue(new NotFoundException('Goal g1 of dog d1'));
    await expect(service.getTraining(user, 't1')).rejects.toThrow(
      'Training not found',
    );
  });

  it('checks goal access before adding a training, including after a revoked share', async () => {
    const { service, repository, goals } = setup();
    goals.getGoal.mockRejectedValue(new NotFoundException());
    await expect(
      service.createTraining(user, 'g1', { title: 'Pozice' }),
    ).rejects.toThrow(NotFoundException);
    expect(repository.createTraining).not.toHaveBeenCalled();
  });

  it('only lets the owner change a dog’s discipline membership', async () => {
    const { service, repository, access } = setup();
    access.getOwnedDog.mockRejectedValue(new ForbiddenException());
    await expect(
      service.setDiscipline(user, 'd1', 'Poslušnost'),
    ).rejects.toThrow(ForbiddenException);
    expect(repository.setDiscipline).not.toHaveBeenCalled();
  });

  it('schedules the selected concrete training within its actual goal', async () => {
    const { service, repository, trainings, activity } = setup();
    repository.getTraining.mockResolvedValue(training);
    await service.schedule(user, 't1', '2026-11-07');
    // TrainingsService.scheduleTraining records the work; counting it here
    // as well would be harmless but redundant.
    expect(activity.recordWorkOnDog).not.toHaveBeenCalled();
    expect(trainings.scheduleTraining).toHaveBeenCalledWith(
      user,
      'g1',
      '2026-11-07',
      expect.any(Date),
      't1',
    );
  });
});

describe('HierarchyService tariff activity (#392)', () => {
  it("records plan work on the goal's dog for trainings and their steps", async () => {
    const { service, repository, activity } = setup();
    repository.getTraining.mockResolvedValue(training);

    await service.createTraining(user, 'g1', { title: 'Pozice' });
    await service.updateTraining(user, 't1', { title: 'Pozice 2' });
    await service.reorderTrainings(user, 'g1', ['t1']);
    await service.createStep(user, 't1', { title: 'Sedni' });
    await service.reorderSteps(user, 't1', []);

    expect(activity.recordWorkOnDog).toHaveBeenCalledTimes(5);
    for (const call of activity.recordWorkOnDog.mock.calls) {
      expect(call).toEqual([user, 'd1']);
    }
  });

  it('records nothing when the goal is not accessible', async () => {
    const { service, goals, activity } = setup();
    goals.getGoal.mockRejectedValue(new NotFoundException());

    await expect(
      service.createTraining(user, 'g1', { title: 'Pozice' }),
    ).rejects.toThrow(NotFoundException);
    expect(activity.recordWorkOnDog).not.toHaveBeenCalled();
  });
});
