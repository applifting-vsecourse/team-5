import { PayRequestDto } from '@/modules/billing/controllers/dto/pay.request.dto';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

const errorsFor = async (body: object): Promise<number> =>
  (await validate(plainToInstance(PayRequestDto, body))).length;

describe('PayRequestDto (#393)', () => {
  it('accepts the two simulated outcomes', async () => {
    expect(await errorsFor({ outcome: 'success' })).toBe(0);
    expect(await errorsFor({ outcome: 'decline' })).toBe(0);
  });

  it('refuses anything else, so it is never stored as a declined attempt', async () => {
    expect(await errorsFor({ outcome: 'maybe' })).toBe(1);
    expect(await errorsFor({})).toBe(1);
  });
});
