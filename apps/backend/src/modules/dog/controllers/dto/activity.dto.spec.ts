import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { ActivitiesQueryDto, CreateActivityDto } from './activity.dto';

// Query values arrive as strings, as in a real request.
const errorsFor = async (query: Record<string, string>): Promise<string[]> => {
  const errors = await validate(plainToInstance(ActivitiesQueryDto, query));
  return errors.map((error) => error.property);
};

describe('CreateActivityDto text limits (#298)', () => {
  it.each(['note', 'skipReason'] as const)(
    'rejects %s longer than 2000 characters',
    async (field) => {
      const errors = await validate(
        plainToInstance(CreateActivityDto, {
          title: 'Trénink',
          [field]: 'a'.repeat(2001),
        }),
      );
      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe(field);
      expect(errors[0].constraints).toHaveProperty('maxLength');
    },
  );

  it.each([undefined, '', 'a'.repeat(2000)])(
    'accepts omitted, empty and boundary-length text',
    async (text) => {
      await expect(
        validate(
          plainToInstance(CreateActivityDto, {
            title: 'Trénink',
            note: text,
            skipReason: text,
          }),
        ),
      ).resolves.toEqual([]);
    },
  );
});

describe('ActivitiesQueryDto (#79)', () => {
  it('accepts no parameters: the controller then uses page 1 of 20', async () => {
    await expect(errorsFor({})).resolves.toEqual([]);
  });

  it('turns query strings into numbers', async () => {
    const dto = plainToInstance(ActivitiesQueryDto, {
      page: '2',
      pageSize: '3',
    });
    expect(dto).toEqual({ page: 2, pageSize: 3 });
    await expect(validate(dto)).resolves.toEqual([]);
  });

  it.each(['1', '50'])('accepts a page size of %s', async (pageSize) => {
    await expect(errorsFor({ pageSize })).resolves.toEqual([]);
  });

  // page 0 would mean a negative skip, which the database refuses.
  it.each(['0', '-1', '1.5', 'abc'])('rejects page %s', async (page) => {
    await expect(errorsFor({ page })).resolves.toEqual(['page']);
  });

  it.each(['0', '51', 'abc'])('rejects a page size of %s', async (pageSize) => {
    await expect(errorsFor({ pageSize })).resolves.toEqual(['pageSize']);
  });
});
