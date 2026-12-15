import seedFlights from './seed-flights.json';
import { lookupAirport } from './airports';
import type { Flight, FlightEvent, FlightQuery, FlightStatus, OnTimeStats } from './types';
import { addMinutes, formatTimeIST, toISTDateKey } from '../utils/time';
import { matchesQuery } from '../utils/flightFilters';

export interface SeedFlight {
  flightNumber: string;
  origin: string;
  destination: string;
  departure: string;
  durationMin: number;
  gate: string;
  status: FlightStatus;
  delayMinutes: number;
  aircraft: string;
  registration: string;
}

const SEED = seedFlights as SeedFlight[];

/** Delays at or above this many minutes count against on-time performance. */
export const ON_TIME_THRESHOLD_MINUTES = 15;

/** Seed times are HH:MM in UTC on the current operating day (the IST calendar date at DEL). */
function todayAtUtc(hhmm: string, now: Date): string {
  const [year, month, day] = toISTDateKey(now).split('-').map(Number);
  const [hours, minutes] = hhmm.split(':').map(Number);
  return new Date(Date.UTC(year, month - 1, day, hours, minutes)).toISOString();
}

export function buildFlight(seed: SeedFlight, now: Date = new Date()): Flight {
  const scheduledDeparture = todayAtUtc(seed.departure, now);
  const delay = seed.status === 'CANCELLED' ? 0 : seed.delayMinutes;
  const estimatedDeparture = addMinutes(scheduledDeparture, delay);
  const scheduledArrival = addMinutes(scheduledDeparture, seed.durationMin);
  return {
    id: `${seed.flightNumber}-${scheduledDeparture.slice(0, 10)}`,
    flightNumber: seed.flightNumber,
    airline: 'Air India',
    origin: lookupAirport(seed.origin),
    destination: lookupAirport(seed.destination),
    scheduledDeparture,
    estimatedDeparture,
    scheduledArrival,
    estimatedArrival: addMinutes(scheduledArrival, delay),
    terminal: 'T3',
    gate: seed.gate,
    status: seed.status,
    delayMinutes: delay,
    aircraft: { type: seed.aircraft, registration: seed.registration },
    updatedAt: addMinutes(scheduledDeparture, -30),
  };
}

export function buildMockFlights(now: Date = new Date()): Flight[] {
  return SEED.map((seed) => buildFlight(seed, now));
}

export function queryMockFlights(query: FlightQuery = {}, now: Date = new Date()): Flight[] {
  const destination = query.destination?.trim().toUpperCase();
  return buildMockFlights(now).filter(
    (flight) =>
      (!query.status || flight.status === query.status) &&
      (!query.gate || flight.gate === query.gate) &&
      (!destination || flight.destination.code === destination) &&
      matchesQuery(flight, query.q ?? ''),
  );
}

export function findMockFlight(flightNumber: string, now: Date = new Date()): Flight | undefined {
  const wanted = flightNumber.trim().toUpperCase();
  return buildMockFlights(now).find((flight) => flight.flightNumber === wanted);
}

export function buildMockEvents(flight: Flight): FlightEvent[] {
  const index = SEED.findIndex((seed) => seed.flightNumber === flight.flightNumber);
  const events: Omit<FlightEvent, 'id' | 'flightNumber'>[] = [
    {
      type: 'STATUS_CHANGED',
      message: `Flight scheduled to depart ${formatTimeIST(flight.scheduledDeparture)} from Terminal 3.`,
      occurredAt: addMinutes(flight.scheduledDeparture, -24 * 60),
    },
  ];

  if (index % 4 === 3) {
    const previousGate = String(Math.max(1, Number(flight.gate) - 2));
    events.push({
      type: 'GATE_CHANGED',
      message: `Gate changed from ${previousGate} to ${flight.gate}.`,
      occurredAt: addMinutes(flight.scheduledDeparture, -150),
    });
  }

  if (flight.status === 'CANCELLED') {
    events.push({
      type: 'STATUS_CHANGED',
      message: 'Flight cancelled due to operational reasons. Please contact Air India for rebooking.',
      occurredAt: addMinutes(flight.scheduledDeparture, -120),
    });
  }

  if (flight.delayMinutes > 0) {
    events.push({
      type: 'DELAY_UPDATED',
      message: `Departure delayed by ${flight.delayMinutes} min. New estimated departure ${formatTimeIST(flight.estimatedDeparture)}.`,
      occurredAt: addMinutes(flight.scheduledDeparture, -90),
    });
  }

  if (['BOARDING', 'DEPARTED', 'ARRIVED'].includes(flight.status)) {
    events.push({
      type: 'BOARDING_STARTED',
      message: `Boarding started at Gate ${flight.gate}.`,
      occurredAt: addMinutes(flight.estimatedDeparture, -45),
    });
  }

  if (flight.status === 'DEPARTED' || flight.status === 'ARRIVED') {
    events.push({
      type: 'STATUS_CHANGED',
      message: `Departed ${flight.origin.city} at ${formatTimeIST(flight.estimatedDeparture)}.`,
      occurredAt: flight.estimatedDeparture,
    });
  }

  return events
    .sort((a, b) => Date.parse(a.occurredAt) - Date.parse(b.occurredAt))
    .map((event, i) => ({
      ...event,
      id: `${flight.flightNumber}-evt-${i + 1}`,
      flightNumber: flight.flightNumber,
    }));
}

export function computeOnTimeStats(flights: readonly Flight[]): OnTimeStats {
  const total = flights.length;
  const cancelled = flights.filter((f) => f.status === 'CANCELLED').length;
  const late = flights.filter(
    (f) =>
      f.status !== 'CANCELLED' &&
      (f.status === 'DELAYED' || f.delayMinutes >= ON_TIME_THRESHOLD_MINUTES),
  );
  const delayed = late.length;
  const onTime = total - delayed - cancelled;
  const totalDelay = late.reduce((sum, f) => sum + f.delayMinutes, 0);
  return {
    total,
    onTime,
    delayed,
    cancelled,
    onTimePercentage: total === 0 ? 0 : Math.round((onTime / total) * 1000) / 10,
    averageDelayMinutes: delayed === 0 ? 0 : Math.round(totalDelay / delayed),
  };
}
