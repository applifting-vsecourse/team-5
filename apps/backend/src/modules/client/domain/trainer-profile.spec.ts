import { normalizeTrainerProfile } from './trainer-profile';

describe('normalizeTrainerProfile', () => {
  it('trims text, turns blanks into null and keeps the first spelling of a discipline', () => {
    expect(
      normalizeTrainerProfile({
        disciplines: [' Poslušnost ', '', 'poslušnost', 'Nosework', '  '],
        bio: '  Trénuji 10 let.  ',
        contact: '   ',
      }),
    ).toEqual({
      disciplines: ['Poslušnost', 'Nosework'],
      bio: 'Trénuji 10 let.',
      contact: null,
    });
  });

  it('treats missing fields as an empty profile', () => {
    expect(normalizeTrainerProfile({})).toEqual({
      disciplines: [],
      bio: null,
      contact: null,
    });
  });
});
