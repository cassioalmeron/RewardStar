import { GameItem, TaskCompletion, getCelebration, getOpenStarPoints } from './Game';
import { Level } from './Level';

const buildItem = (overrides: Partial<GameItem>): GameItem => ({
  id: 1,
  description: 'Task',
  level: Level.Easy,
  monday: true,
  tuesday: true,
  wednesday: true,
  thursday: true,
  friday: true,
  ...overrides,
});

describe('getOpenStarPoints', () => {
  it('counts every day the task is on as open when nothing is marked', () => {
    expect(getOpenStarPoints([buildItem({})], {})).toBe(5);
  });

  it('skips days the task is off', () => {
    const item = buildItem({ wednesday: false, friday: false });
    expect(getOpenStarPoints([item], {})).toBe(3);
  });

  it('skips stars that are done', () => {
    const completions: TaskCompletion = {
      1: { monday: true, tuesday: true, wednesday: false, thursday: false, friday: false },
    };
    expect(getOpenStarPoints([buildItem({})], completions)).toBe(3);
  });

  it('weighs each open star by its level', () => {
    const items = [
      buildItem({ id: 1, level: Level.Easy, monday: true, tuesday: false, wednesday: false, thursday: false, friday: false }),
      buildItem({ id: 2, level: Level.Medium, monday: true, tuesday: true, wednesday: false, thursday: false, friday: false }),
      buildItem({ id: 3, level: Level.Hard, monday: true, tuesday: true, wednesday: true, thursday: false, friday: false }),
    ];
    expect(getOpenStarPoints(items, {})).toBe(1 + 4 + 9);
  });

  it('is 0 when every open star is done', () => {
    const completions: TaskCompletion = {
      1: { monday: true, tuesday: true, wednesday: true, thursday: true, friday: true },
    };
    expect(getOpenStarPoints([buildItem({})], completions)).toBe(0);
  });
});

describe('getCelebration', () => {
  it.each([
    [7, 6, 'win'],
    [8, 5, 'win'],
    [6, 4, null],
    [6, 3, null],
    [3, 0, 'perfect'],
    [9, 0, 'perfect'],
    [0, 0, null],
    [10, 8, null],
  ])('from %i to %i open points gives %s', (before, after, expected) => {
    expect(getCelebration(before, after)).toBe(expected);
  });
});
