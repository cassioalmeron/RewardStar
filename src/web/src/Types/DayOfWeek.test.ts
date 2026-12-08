import { DayOfWeek, WEEK_DAYS, isPastDay } from './DayOfWeek';

const MONDAY = new Date(2026, 11, 7);
const WEDNESDAY = new Date(2026, 11, 9);
const SATURDAY = new Date(2026, 11, 12);
const SUNDAY = new Date(2026, 11, 13);

const pastDays = (today: Date): DayOfWeek[] =>
  WEEK_DAYS.filter(({ key }) => isPastDay(key, today)).map(({ key }) => key);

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
