import { accessibleDogWhere } from './dog-access.where';

describe('accessibleDogWhere (#295)', () => {
  it('filters to active dogs owned by or shared with the user by default', () => {
    expect(accessibleDogWhere('user-1')).toEqual({
      isArchived: false,
      OR: [
        { ownerId: 'user-1' },
        { shares: { some: { trainerId: 'user-1' } } },
      ],
    });
  });

  it('includes archived dogs for the owner only when includeArchivedForOwner is true', () => {
    expect(
      accessibleDogWhere('user-1', { includeArchivedForOwner: true }),
    ).toEqual({
      OR: [
        { ownerId: 'user-1' },
        {
          isArchived: false,
          shares: { some: { trainerId: 'user-1' } },
        },
      ],
    });
  });
});
