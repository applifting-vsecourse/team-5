import {
  countTemplateContent,
  isGeneralDiscipline,
  matchingDisciplineName,
  sameDisciplineName,
  snapshotTrainings,
  type SnapshotTraining,
} from './goal-template-content';

const training = (
  overrides: Partial<SnapshotTraining> & { title: string },
): SnapshotTraining => ({
  position: 0,
  isArchived: false,
  steps: [],
  ...overrides,
});

describe('goal template content', () => {
  it('copies the plan and leaves out archived trainings, dates and ids', () => {
    const content = snapshotTrainings(
      'Klidný příchod.',
      'Pes přijde na povel.',
      [
        training({
          title: 'Archiv',
          position: 0,
          isArchived: true,
          steps: [
            {
              id: 'old',
              parentId: null,
              position: 0,
              title: 'Nebrat',
              durationMinutes: 9,
              instruction: null,
              criterion: null,
            },
          ],
        }),
        training({
          title: 'Základ',
          position: 1,
          steps: [
            {
              id: 'root',
              parentId: null,
              position: 0,
              title: 'Přivolání',
              durationMinutes: 5,
              instruction: 'Odlož a zavolej.',
              criterion: 'Přijde napoprvé.',
            },
            {
              id: 'part',
              parentId: 'root',
              position: 0,
              title: 'Krátká vzdálenost',
              durationMinutes: 2,
              instruction: null,
              criterion: null,
            },
          ],
        }),
      ],
    );

    expect(content).toEqual({
      version: 1,
      principle: 'Klidný příchod.',
      criterion: 'Pes přijde na povel.',
      trainings: [
        {
          title: 'Základ',
          steps: [
            {
              title: 'Přivolání',
              durationMinutes: 5,
              instruction: 'Odlož a zavolej.',
              criterion: 'Přijde napoprvé.',
              subSteps: [
                {
                  title: 'Krátká vzdálenost',
                  durationMinutes: 2,
                  instruction: null,
                  criterion: null,
                },
              ],
            },
          ],
        },
      ],
    });
    expect(JSON.stringify(content)).not.toContain('old');
    expect(JSON.stringify(content)).not.toContain('root');
    expect(countTemplateContent(content)).toEqual({
      trainingCount: 1,
      stepCount: 2,
    });
  });

  it('pairs discipline names without regard to letter case', () => {
    expect(sameDisciplineName(' Agility ', 'agility')).toBe(true);
    expect(sameDisciplineName('Poslušnost', 'Nosework')).toBe(false);
    expect(matchingDisciplineName('Agility', ['přivolání', 'agility'])).toBe(
      'agility',
    );
    expect(matchingDisciplineName('Agility', ['agility', 'Agility'])).toBe(
      'Agility',
    );
    expect(matchingDisciplineName('Agility', ['Poslušnost'])).toBeNull();
  });

  it('treats a missing discipline and Obecné as the same non-template case', () => {
    expect(isGeneralDiscipline(null)).toBe(true);
    expect(isGeneralDiscipline('  ')).toBe(true);
    expect(isGeneralDiscipline('Obecné')).toBe(true);
    expect(isGeneralDiscipline('obecné')).toBe(true);
    expect(isGeneralDiscipline('Poslušnost')).toBe(false);
  });
});
