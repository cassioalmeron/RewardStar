import { Level } from './Level';
import { DayOfWeek } from './DayOfWeek';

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
