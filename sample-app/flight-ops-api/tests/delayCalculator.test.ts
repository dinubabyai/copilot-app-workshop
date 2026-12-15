import { describe, expect, it } from 'vitest';
import { buildSeedFlights } from '../src/data/seed.js';
import type { Flight } from '../src/domain/types.js';
import {
  classifyDelay,
  computeDelayMinutes,
  computeOnTimeStats,
  isOnTime,
} from '../src/services/delayCalculator.js';

const flight = (overrides: Partial<Flight>): Flight => ({ ...buildSeedFlights('2026-12-16')[0]!, ...overrides });

describe('delay calculator', () => {
  it('computes delay in whole minutes and never goes negative', () => {
    expect(computeDelayMinutes('2026-12-16T04:30:00Z', '2026-12-16T05:10:00Z')).toBe(40);
    expect(computeDelayMinutes('2026-12-16T04:30:00Z', '2026-12-16T04:20:00Z')).toBe(0);
  });

  it.each([
    [0, 'ON_TIME'],
    [14, 'ON_TIME'],
    [15, 'MINOR'],
    [59, 'MINOR'],
    [60, 'SIGNIFICANT'],
    [180, 'SEVERE'],
  ] as const)('classifies a %i minute delay as %s', (minutes, expected) => {
    expect(classifyDelay(minutes)).toBe(expected);
  });

  it('treats delays under 15 minutes as on time', () => {
    expect(isOnTime(flight({ delayMinutes: 14 }))).toBe(true);
    expect(isOnTime(flight({ delayMinutes: 15 }))).toBe(false);
  });

  it('computes on-time stats for the seeded day', () => {
    expect(computeOnTimeStats(buildSeedFlights('2026-12-16'))).toMatchObject({
      total: 20,
      delayed: 5,
      cancelled: 1,
      averageDelayMinutes: 10,
    });
  });

  it('returns zeros for an empty list', () => {
    expect(computeOnTimeStats([])).toEqual({
      total: 0,
      onTime: 0,
      delayed: 0,
      cancelled: 0,
      onTimePercentage: 0,
      averageDelayMinutes: 0,
    });
  });
});
