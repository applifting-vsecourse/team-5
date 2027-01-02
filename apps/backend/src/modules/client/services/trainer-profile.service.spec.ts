import { TrainerProfileRepository } from '@/modules/client/repositories/trainer-profile.repository';
import { Identity } from '@/shared/auth/domain/identity';
import { NotFoundException } from '@nestjs/common';
import { mock } from 'jest-mock-extended';
import { TrainerProfileService } from './trainer-profile.service';

const trainer = { id: 't1', role: 'trainer' } as Identity;
const client = { id: 'c1', role: 'user' } as Identity;
const stranger = { id: 'x1', role: 'user' } as Identity;
const profile = { disciplines: ['Agility'], bio: 'Ahoj', contact: null };

const setup = () => {
  const repository = mock<TrainerProfileRepository>();
  repository.findByTrainerId.mockResolvedValue(profile);
  repository.isVisibleTo.mockImplementation(
    async (trainerId, viewerId) => trainerId === 't1' && viewerId === 'c1',
  );
  repository.save.mockImplementation(async (_, saved) => saved);
  return { repository, service: new TrainerProfileService(repository) };
};

describe('TrainerProfileService', () => {
  it('saves the normalized profile of the signed-in trainer only', async () => {
    const { service, repository } = setup();
    await expect(
      service.updateOwnProfile(trainer, {
        disciplines: ['Agility', ' agility '],
        bio: '  ',
        contact: ' 777 123 456 ',
      }),
    ).resolves.toEqual({
      disciplines: ['Agility'],
      bio: null,
      contact: '777 123 456',
    });
    expect(repository.save).toHaveBeenCalledWith('t1', {
      disciplines: ['Agility'],
      bio: null,
      contact: '777 123 456',
    });
  });

  it('shows the profile to a connected handler and to the trainer', async () => {
    const { service } = setup();
    await expect(service.getProfileFor(client, 't1')).resolves.toEqual(profile);
    await expect(service.getProfileFor(trainer, 't1')).resolves.toEqual(
      profile,
    );
  });

  it('hides the profile from anyone without a connection or shared dog', async () => {
    const { service, repository } = setup();
    await expect(service.getProfileFor(stranger, 't1')).rejects.toThrow(
      NotFoundException,
    );
    expect(repository.findByTrainerId).not.toHaveBeenCalled();
  });
});
