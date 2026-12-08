export type DayOfWeek = 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday';

export const WEEK_DAYS: { key: DayOfWeek; label: string; shortLabel: string }[] = [
  { key: 'monday', label: 'Monday', shortLabel: 'Mon' },
  { key: 'tuesday', label: 'Tuesday', shortLabel: 'Tue' },
  { key: 'wednesday', label: 'Wednesday', shortLabel: 'Wed' },
  { key: 'thursday', label: 'Thursday', shortLabel: 'Thu' },
  { key: 'friday', label: 'Friday', shortLabel: 'Fri' },
];

const SATURDAY_AND_SUNDAY_POSITION = WEEK_DAYS.length;

export function isPastDay(day: DayOfWeek, today: Date): boolean {
  const dayPosition = WEEK_DAYS.findIndex(({ key }) => key === day);
  const weekday = today.getDay();
  const todayPosition = weekday >= 1 && weekday <= 5 ? weekday - 1 : SATURDAY_AND_SUNDAY_POSITION;
  return dayPosition < todayPosition;
}
