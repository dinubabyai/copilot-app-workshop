import { describe, expect, it } from 'vitest';
import { buildMockFlights } from '../api/mockData';
import { EMPTY_FILTERS, filterFlights, normaliseFlightNumber, sortByDeparture, uniqueGates } from './flightFilters';
import { validateTrackForm } from './trackValidation';

const NOW = new Date('2026-12-15T00:00:00Z');
const flights = buildMockFlights(NOW);

describe('filterFlights', () => {
  it('returns every flight with empty filters', () => {
    expect(filterFlights(flights, EMPTY_FILTERS)).toHaveLength(20);
  });

  it('matches flight numbers with or without the hyphen', () => {
    expect(filterFlights(flights, { ...EMPTY_FILTERS, query: 'ai-503' }).map((f) => f.flightNumber)).toEqual(['AI-503']);
    expect(filterFlights(flights, { ...EMPTY_FILTERS, query: 'AI503' }).map((f) => f.flightNumber)).toEqual(['AI-503']);
  });

  it('matches destination city and IATA code', () => {
    expect(filterFlights(flights, { ...EMPTY_FILTERS, query: 'bengaluru' })[0].flightNumber).toBe('AI-503');
    expect(filterFlights(flights, { ...EMPTY_FILTERS, query: 'LHR' })[0].flightNumber).toBe('AI-111');
  });

  it('filters by status', () => {
    const delayed = filterFlights(flights, { ...EMPTY_FILTERS, status: 'DELAYED' });
    expect(delayed.map((f) => f.flightNumber)).toEqual(['AI-503', 'AI-2803', 'AI-915', 'AI-127']);
  });

  it('combines status and gate filters', () => {
    const result = filterFlights(flights, { query: '', status: 'DELAYED', gate: '15' });
    expect(result.map((f) => f.flightNumber)).toEqual(['AI-2803', 'AI-127']);
  });
});

describe('helpers', () => {
  it('lists unique gates in numeric order', () => {
    expect(uniqueGates(flights)).toEqual(['12', '14', '15', '17']);
  });

  it('sorts by scheduled departure', () => {
    const reversed = [...flights].reverse();
    expect(sortByDeparture(reversed)[0].flightNumber).toBe('AI-101');
  });

  it('normalises loosely typed flight numbers', () => {
    expect(normaliseFlightNumber(' ai 503 ')).toBe('AI-503');
    expect(normaliseFlightNumber('ai503')).toBe('AI-503');
  });
});

describe('validateTrackForm', () => {
  it('accepts a valid flight number and date', () => {
    expect(validateTrackForm('AI-503', '2026-12-15')).toEqual({});
  });

  it('rejects malformed flight numbers', () => {
    expect(validateTrackForm('XY-12', '2026-12-15').flightNumber).toMatch(/AI-/);
    expect(validateTrackForm('AI-1', '2026-12-15').flightNumber).toBeDefined();
    expect(validateTrackForm('AI-12345', '2026-12-15').flightNumber).toBeDefined();
  });

  it('requires both fields', () => {
    expect(validateTrackForm('', '')).toEqual({
      flightNumber: expect.stringContaining('Enter a flight number'),
      travelDate: expect.stringContaining('travel date'),
    });
  });
});
