import { describe, expect, it } from 'vitest';
import { formatIst } from '../src/utils/time.js';

describe('formatIst', () => {
  it('converts UTC to IST (UTC+05:30)', () => {
    expect(formatIst('2026-12-16T04:30:00.000Z')).toBe('10:00 IST');
  });

  it('handles the day boundary', () => {
    expect(formatIst('2026-12-16T19:00:00.000Z')).toBe('00:30 IST');
  });
});
