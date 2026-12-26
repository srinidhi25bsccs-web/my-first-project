import {
  addDays,
  calculateDurationMinutes,
  daysBetween,
  formatDate,
  formatDateTime,
  formatDuration,
  formatTime,
  getPeriodRange,
  isWithinPeriod,
  toDate,
  isValidDate,
} from '../utils/dateUtils';

describe('date helper functions', () => {
  test('parses ISO strings, Date objects and timestamps safely', () => {
    expect(toDate('2026-12-24T10:00:00.000Z')).toBeInstanceOf(Date);
    expect(toDate(new Date(0))?.getTime()).toBe(0);
    expect(toDate(0)?.getTime()).toBe(0);
    expect(toDate('not-a-date')).toBeNull();
    expect(toDate(null)).toBeNull();
    expect(isValidDate('2026-12-24')).toBe(true);
    expect(isValidDate('invalid')).toBe(false);
  });

  test('formats durations in minutes into readable strings', () => {
    expect(formatDuration(0)).toBe('0m');
    expect(formatDuration(45)).toBe('45m');
    expect(formatDuration(60)).toBe('1h');
    expect(formatDuration(135)).toBe('2h 15m');
    expect(formatDuration(-10)).toBe('0m');
    expect(formatDuration('90')).toBe('1h 30m');
  });

  test('computes duration using epoch milliseconds (timezone/DST safe)', () => {
    const start = '2026-03-08T01:30:00-08:00';
    const end = '2026-03-08T03:30:00-07:00'; // DST spring-forward day
    expect(calculateDurationMinutes(start, end)).toBe(60);
    expect(calculateDurationMinutes('2026-12-24T09:00:00Z', '2026-12-24T10:30:00Z')).toBe(90);
    expect(calculateDurationMinutes('2026-12-24T10:00:00Z', '2026-12-24T09:00:00Z')).toBe(0);
    expect(calculateDurationMinutes(null, '2026-12-24T09:00:00Z')).toBe(0);
    expect(calculateDurationMinutes('bad', 'bad')).toBe(0);
  });

  test('formats dates and times for display', () => {
    const value = '2026-12-24T15:05:00Z';
    expect(formatDate(value)).toContain('2026');
    expect(formatTime(value)).toMatch(/:/);
    expect(formatDateTime(value)).toContain(',');
    expect(formatDate('bad')).toBe('Unknown');
    expect(formatTime(null)).toBe('Unknown');
  });

  test('calculates day differences and offsets', () => {
    const now = new Date('2026-12-24T12:00:00Z');
    expect(daysBetween(addDays(now, -3), now)).toBe(3);
    expect(daysBetween(addDays(now, 5), now)).toBe(-5);
    expect(daysBetween('invalid', now)).toBeNull();
    expect(new Date(addDays(now, 2)).getDate()).toBe(26);
  });

  test('determines Daily, Weekly and Monthly reporting ranges', () => {
    const now = new Date('2026-12-24T15:00:00Z');
    const hoursAgo = (h) => new Date(now.getTime() - h * 3600000).toISOString();
    const daysAgo = (d) => new Date(now.getTime() - d * 86400000).toISOString();

    const daily = getPeriodRange('Daily', now);
    expect(daily.start.getHours()).toBe(0);
    expect(isWithinPeriod(hoursAgo(1), 'Daily', now)).toBe(true);
    expect(isWithinPeriod(daysAgo(1), 'Daily', now)).toBe(false);

    expect(isWithinPeriod(daysAgo(3), 'Weekly', now)).toBe(true);
    expect(isWithinPeriod(daysAgo(10), 'Weekly', now)).toBe(false);

    expect(isWithinPeriod(daysAgo(20), 'Monthly', now)).toBe(true);
    expect(isWithinPeriod(daysAgo(60), 'Monthly', now)).toBe(false);
    expect(isWithinPeriod(daysAgo(400), 'All', now)).toBe(true);
    expect(isWithinPeriod('bad', 'Daily', now)).toBe(false);
  });
});
