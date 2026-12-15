import { describe, expect, it } from 'vitest';
import { formatTimeIST } from '../utils/time';
import { buildMockEvents, buildMockFlights, computeOnTimeStats, findMockFlight } from './mockData';

const NOW = new Date('2026-12-15T00:00:00Z');

describe('mock data', () => {
  it('builds 20 complete Air India flights for today in UTC', () => {
    const flights = buildMockFlights(NOW);
    expect(flights).toHaveLength(20);
    for (const flight of flights) {
      expect(flight.airline).toBe('Air India');
      expect(flight.terminal).toBe('T3');
      expect(flight.scheduledDeparture.startsWith('2026-12-15T')).toBe(true);
      expect(flight.destination.city).not.toBe(flight.destination.code);
    }
  });

  it('applies the delay to estimated departure and arrival', () => {
    const flight = findMockFlight('ai-503', NOW);
    expect(flight).toBeDefined();
    expect(formatTimeIST(flight!.scheduledDeparture)).toBe('10:00 IST');
    expect(formatTimeIST(flight!.estimatedDeparture)).toBe('10:40 IST');
    expect(formatTimeIST(flight!.estimatedArrival)).toBe('13:30 IST');
  });

  it('creates a chronological event timeline', () => {
    const events = buildMockEvents(findMockFlight('AI-503', NOW)!);
    expect(events.map((e) => e.type)).toEqual(['STATUS_CHANGED', 'GATE_CHANGED', 'DELAY_UPDATED']);
    expect(events[2].message).toContain('40 min');
  });

  it('computes on-time statistics', () => {
    expect(computeOnTimeStats(buildMockFlights(NOW))).toEqual({
      total: 20,
      onTime: 14,
      delayed: 5,
      cancelled: 1,
      onTimePercentage: 70,
      averageDelayMinutes: 38,
    });
  });
});
