import { TrainerActivityRepository } from '@/modules/billing/repositories/trainer-activity.repository';
import { TariffService } from '@/modules/billing/services/tariff.service';
import { TrainerActivityService } from '@/modules/billing/services/trainer-activity.service';
import { Identity } from '@/shared/auth/domain/identity';
import { ForbiddenException } from '@nestjs/common';
import { mock } from 'jest-mock-extended';

const trainer = new Identity('t1', 't1@example.test', 'Trenér', 'trainer');
const handler = new Identity('h1', 'h1@example.test', 'Psovod', 'user');
const now = new Date('2027-01-15T10:00:00Z');

describe('TariffService (#392)', () => {
  it("returns the trainer's active clients and amount for the current month", async () => {
    const repository = mock<TrainerActivityRepository>();
    repository.countActiveClients.mockResolvedValue(10);
    const service = new TariffService(repository);

    await expect(service.getCurrentTariff(trainer, now)).resolves.toMatchObject(
      { month: '2027-01', activeClients: 10, amountCzk: 343 },
    );
    expect(repository.countActiveClients).toHaveBeenCalledWith('t1', '2027-01');
  });

  it('refuses a handler: only a trainer has a tariff', async () => {
    const repository = mock<TrainerActivityRepository>();
    const service = new TariffService(repository);

    await expect(service.getCurrentTariff(handler, now)).rejects.toThrow(
      ForbiddenException,
    );
    expect(repository.countActiveClients).not.toHaveBeenCalled();
  });
});

describe('TrainerActivityService (#392)', () => {
  it('records a trainer’s work for the month it happened in Prague', async () => {
    const repository = mock<TrainerActivityRepository>();
    const service = new TrainerActivityService(repository);

    await service.recordWorkOnDog(
      trainer,
      'dog-1',
      new Date('2027-01-31T23:30:00Z'),
    );

    expect(repository.recordWorkOnDog).toHaveBeenCalledWith(
      't1',
      'dog-1',
      '2027-02',
    );
  });

  it('ignores the handler’s own work on their dog', async () => {
    const repository = mock<TrainerActivityRepository>();
    const service = new TrainerActivityService(repository);

    await service.recordWorkOnDog(handler, 'dog-1', now);

    expect(repository.recordWorkOnDog).not.toHaveBeenCalled();
  });
});
