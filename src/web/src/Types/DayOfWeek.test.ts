import { DayOfWeek, WEEK_DAYS, isPastDay, isUpcomingDay } from './DayOfWeek';

const FRIDAY = new Date(2026, 11, 11);
const MONDAY = new Date(2026, 11, 7);
const WEDNESDAY = new Date(2026, 11, 9);
const SATURDAY = new Date(2026, 11, 12);
const SUNDAY = new Date(2026, 11, 13);

const pastDays = (today: Date): DayOfWeek[] =>
  WEEK_DAYS.filter(({ key }) => isPastDay(key, today)).map(({ key }) => key);

const upcomingDays = (today: Date): DayOfWeek[] =>
  WEEK_DAYS.filter(({ key }) => isUpcomingDay(key, today)).map(({ key }) => key);

describe('isPastDay', () => {
  it('marks Monday and Tuesday as past on a Wednesday', () => {
    expect(pastDays(WEDNESDAY)).toEqual(['monday', 'tuesday']);
  });

  it('marks no day as past on a Monday', () => {
    expect(pastDays(MONDAY)).toEqual([]);
  });

  it('marks all five days as past on a Saturday', () => {
    expect(pastDays(SATURDAY)).toHaveLength(5);
  });

  it('marks all five days as past on a Sunday', () => {
    expect(pastDays(SUNDAY)).toHaveLength(5);
  });
});

describe('isUpcomingDay', () => {
  it('marks Thursday and Friday as upcoming on a Wednesday', () => {
    expect(upcomingDays(WEDNESDAY)).toEqual(['thursday', 'friday']);
  });

  it('marks Tuesday to Friday as upcoming on a Monday', () => {
    expect(upcomingDays(MONDAY)).toEqual(['tuesday', 'wednesday', 'thursday', 'friday']);
  });

  it('marks no day as upcoming on a Friday', () => {
    expect(upcomingDays(FRIDAY)).toEqual([]);
  });

  it('marks no day as upcoming on a Saturday', () => {
    expect(upcomingDays(SATURDAY)).toEqual([]);
  });

  it('marks no day as upcoming on a Sunday', () => {
    expect(upcomingDays(SUNDAY)).toEqual([]);
  });
});
