export type DayOfWeek = 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday';

export const WEEK_DAYS: { key: DayOfWeek; label: string; shortLabel: string }[] = [
  { key: 'monday', label: 'Monday', shortLabel: 'Mon' },
  { key: 'tuesday', label: 'Tuesday', shortLabel: 'Tue' },
  { key: 'wednesday', label: 'Wednesday', shortLabel: 'Wed' },
  { key: 'thursday', label: 'Thursday', shortLabel: 'Thu' },
  { key: 'friday', label: 'Friday', shortLabel: 'Fri' },
];

const SATURDAY_AND_SUNDAY_POSITION = WEEK_DAYS.length;

const dayPositionOf = (day: DayOfWeek) => WEEK_DAYS.findIndex(({ key }) => key === day);

function todayPositionOf(today: Date): number {
  const weekday = today.getDay();
  return weekday >= 1 && weekday <= 5 ? weekday - 1 : SATURDAY_AND_SUNDAY_POSITION;
}

export function isPastDay(day: DayOfWeek, today: Date): boolean {
  return dayPositionOf(day) < todayPositionOf(today);
}

export function isUpcomingDay(day: DayOfWeek, today: Date): boolean {
  return dayPositionOf(day) > todayPositionOf(today);
}
