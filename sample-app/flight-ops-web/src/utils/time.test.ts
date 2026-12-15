import { describe, expect, it } from 'vitest';
import { addMinutes, formatDelay, formatDuration, formatTimeIST, minutesBetween, toISTDateKey } from './time';

describe('formatTimeIST', () => {
  it('converts a UTC instant to IST (UTC+5:30)', () => {
    expect(formatTimeIST('2026-12-15T04:30:00.000Z')).toBe('10:00 IST');
  });

  it('uses a 24 hour clock and wraps past midnight', () => {
    expect(formatTimeIST('2026-12-15T20:10:00Z')).toBe('01:40 IST');
  });

  it('returns a placeholder for invalid input', () => {
    expect(formatTimeIST('not-a-date')).toBe('--:--');
  });
});

describe('toISTDateKey', () => {
  it('rolls the calendar date forward when IST is past midnight', () => {
    expect(toISTDateKey('2026-12-15T19:00:00Z')).toBe('2026-12-16');
    expect(toISTDateKey('2026-12-15T18:00:00Z')).toBe('2026-12-15');
  });
});

describe('formatDuration', () => {
  it.each([
    [170, '2h 50m'],
    [60, '1h'],
    [45, '45m'],
    [960, '16h'],
    [0, '0m'],
  ])('formats %i minutes as %s', (minutes, expected) => {
    expect(formatDuration(minutes)).toBe(expected);
  });
});

describe('formatDelay', () => {
  it('formats short delays in minutes', () => {
    expect(formatDelay(40)).toBe('+40 min');
  });

  it('formats long delays in hours and minutes', () => {
    expect(formatDelay(75)).toBe('+1h 15m');
  });

  it('treats zero or negative delays as on time', () => {
    expect(formatDelay(0)).toBe('On time');
    expect(formatDelay(-5)).toBe('On time');
  });
});

describe('minutesBetween / addMinutes', () => {
  it('round-trips minutes between timestamps', () => {
    const start = '2026-12-15T04:30:00.000Z';
    expect(addMinutes(start, 40)).toBe('2026-12-15T05:10:00.000Z');
    expect(minutesBetween(start, addMinutes(start, 170))).toBe(170);
  });
});
