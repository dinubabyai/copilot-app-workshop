import type { Flight, FlightStatus } from '../api/types';

export interface FlightFilters {
  query: string;
  status: FlightStatus | '';
  gate: string;
}

export const EMPTY_FILTERS: FlightFilters = { query: '', status: '', gate: '' };

function normalise(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, '');
}

export function matchesQuery(flight: Flight, query: string): boolean {
  const needle = normalise(query);
  if (!needle) return true;
  const haystack = [
    flight.flightNumber,
    flight.flightNumber.replace('-', ''),
    flight.destination.code,
    flight.destination.city,
    flight.destination.airport,
  ].map(normalise);
  return haystack.some((value) => value.includes(needle));
}

export function filterFlights(flights: readonly Flight[], filters: FlightFilters): Flight[] {
  return flights.filter(
    (flight) =>
      matchesQuery(flight, filters.query) &&
      (!filters.status || flight.status === filters.status) &&
      (!filters.gate || flight.gate === filters.gate),
  );
}

export function uniqueGates(flights: readonly Flight[]): string[] {
  return [...new Set(flights.map((f) => f.gate))].sort((a, b) =>
    a.localeCompare(b, undefined, { numeric: true }),
  );
}

export function sortByDeparture(flights: readonly Flight[]): Flight[] {
  return [...flights].sort(
    (a, b) => Date.parse(a.scheduledDeparture) - Date.parse(b.scheduledDeparture),
  );
}

export const FLIGHT_NUMBER_PATTERN = /^AI-\d{2,4}$/;

export function normaliseFlightNumber(input: string): string {
  const compact = input.trim().toUpperCase().replace(/\s+/g, '');
  const match = /^AI-?(\d+)$/.exec(compact);
  return match ? `AI-${match[1]}` : compact;
}
