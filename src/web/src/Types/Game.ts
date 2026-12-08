import { Level } from './Level';
import { DayOfWeek, WEEK_DAYS } from './DayOfWeek';
import { LEVEL_POINTS } from './Level';

export interface GameItem {
  id: number;
  description: string;
  level: Level;
  monday: boolean;
  tuesday: boolean;
  wednesday: boolean;
  thursday: boolean;
  friday: boolean;
}

export interface CompletionDays {
  monday: boolean;
  tuesday: boolean;
  wednesday: boolean;
  thursday: boolean;
  friday: boolean;
}

export interface TaskCompletion {
  [key: number]: CompletionDays;
}

export function isDayComplete(items: GameItem[], completions: TaskCompletion, day: DayOfWeek): boolean {
  return items.every(item => {
    if (item[day] === false) {
      return true;
    }
    const itemCompletions = completions[item.id];
    return Boolean(itemCompletions && itemCompletions[day]);
  });
}

export const WIN_OPEN_STAR_POINTS = 6;

export type CelebrationKind = 'win' | 'perfect';

export function getOpenStarPoints(items: GameItem[], completions: TaskCompletion): number {
  return items.reduce((total, item) => {
    const done = completions[item.id];
    const openDays = WEEK_DAYS.filter(({ key }) => item[key] && !done?.[key]).length;
    return total + openDays * LEVEL_POINTS[item.level];
  }, 0);
}

export function isGameWon(items: GameItem[], completions: TaskCompletion): boolean {
  return getOpenStarPoints(items, completions) <= WIN_OPEN_STAR_POINTS;
}

export function getCelebration(openPointsBefore: number, openPointsAfter: number): CelebrationKind | null {
  if (openPointsBefore > 0 && openPointsAfter === 0) return 'perfect';
  if (openPointsBefore > WIN_OPEN_STAR_POINTS && openPointsAfter > 0 && openPointsAfter <= WIN_OPEN_STAR_POINTS) {
    return 'win';
  }
  return null;
}
