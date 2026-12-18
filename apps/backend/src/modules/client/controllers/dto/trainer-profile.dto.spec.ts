import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { UpdateTrainerProfileDto } from './trainer-profile.dto';

const errorsOf = async (body: object) =>
  (await validate(plainToInstance(UpdateTrainerProfileDto, body))).map(
    (error) => error.property,
  );

describe('UpdateTrainerProfileDto', () => {
  it('accepts an empty profile and null text fields', async () => {
    await expect(errorsOf({ disciplines: [] })).resolves.toEqual([]);
    await expect(
      errorsOf({ disciplines: [], bio: null, contact: null }),
    ).resolves.toEqual([]);
  });

  it('accepts a 300-character introduction after trimming surrounding spaces', async () => {
    await expect(
      errorsOf({ disciplines: [], bio: `  ${'a'.repeat(300)}  ` }),
    ).resolves.toEqual([]);
  });

  it('rejects an introduction over 300 characters and a contact over 200', async () => {
    await expect(
      errorsOf({
        disciplines: [],
        bio: 'a'.repeat(301),
        contact: 'b'.repeat(201),
      }),
    ).resolves.toEqual(['bio', 'contact']);
  });

  it('rejects too many, too long or non-text disciplines', async () => {
    await expect(
      errorsOf({ disciplines: Array.from({ length: 11 }, (_, i) => `D${i}`) }),
    ).resolves.toEqual(['disciplines']);
    await expect(errorsOf({ disciplines: ['a'.repeat(61)] })).resolves.toEqual([
      'disciplines',
    ]);
    await expect(errorsOf({ disciplines: [1] })).resolves.toEqual([
      'disciplines',
    ]);
    await expect(errorsOf({})).resolves.toEqual(['disciplines']);
  });
});
