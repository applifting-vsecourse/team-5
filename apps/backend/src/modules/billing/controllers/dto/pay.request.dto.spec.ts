import { PayRequestDto } from '@/modules/billing/controllers/dto/pay.request.dto';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

const errorsFor = async (body: object): Promise<string[]> =>
  (await validate(plainToInstance(PayRequestDto, body))).map(
    (error) => error.property,
  );

const statement = { month: '2026-12', amountCzk: 294, activeClients: 9 };

describe('PayRequestDto (#393)', () => {
  it('accepts the two simulated outcomes with the confirmed statement', async () => {
    expect(await errorsFor({ outcome: 'success', ...statement })).toEqual([]);
    expect(await errorsFor({ outcome: 'decline', ...statement })).toEqual([]);
  });

  it('refuses another outcome, so it is never stored as a declined attempt', async () => {
    expect(await errorsFor({ outcome: 'maybe', ...statement })).toEqual([
      'outcome',
    ]);
  });

  it('requires the statement the trainer confirmed', async () => {
    expect(await errorsFor({ outcome: 'success' })).toEqual([
      'month',
      'amountCzk',
      'activeClients',
    ]);
    expect(
      await errorsFor({ outcome: 'success', ...statement, month: '2026-13' }),
    ).toEqual(['month']);
    expect(
      await errorsFor({ outcome: 'success', ...statement, amountCzk: 29.4 }),
    ).toEqual(['amountCzk']);
  });
});
