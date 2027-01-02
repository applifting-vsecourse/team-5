import { clientActivity } from '@/modules/billing/domain/client-activity';
import { Identity } from '@/shared/auth/domain/identity';

const trainer = new Identity('t1', 't1@example.test', 'Trenér', 'trainer');
const handler = new Identity('h1', 'h1@example.test', 'Psovod', 'user');

describe('clientActivity (#392)', () => {
  it('counts a trainer’s work for the month it happened in Prague', () => {
    expect(
      clientActivity(trainer, 'dog-1', new Date('2027-01-31T23:30:00Z')),
    ).toEqual({ trainerId: 't1', dogId: 'dog-1', month: '2027-02' });
  });

  it('ignores the handler’s own work on their dog', () => {
    expect(clientActivity(handler, 'dog-1')).toBeUndefined();
  });
});
