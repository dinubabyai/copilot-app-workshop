import { createRequire } from 'node:module';
import type {
  Flight,
  FlightEvent,
  FlightStatus,
  NotificationChannel,
  Passenger,
} from '../domain/types.js';
import { table, type Database } from '../store/database.js';
import { addMinutes, todayUtc, utcAt } from '../utils/time.js';
import { airport } from './airports.js';

interface SeedFlight {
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

const require = createRequire(import.meta.url);
const SEED_FLIGHTS = require('./seed-flights.json') as SeedFlight[];

const FIRST_NAMES = [
  'Priya', 'Arjun', 'Ananya', 'Rohan', 'Meera', 'Vikram', 'Kavya', 'Aditya', 'Sneha', 'Rahul',
  'Isha', 'Karan', 'Divya', 'Sanjay', 'Neha', 'Amit', 'Pooja', 'Farhan', 'Lakshmi', 'Gurpreet',
  'Emily', 'James', 'Sofia', 'Daniel',
];
const LAST_NAMES = [
  'Nair', 'Sharma', 'Iyer', 'Kapoor', 'Reddy', 'Singh', 'Menon', 'Gupta', 'Das', 'Patel',
  'Banerjee', 'Khan', 'Joshi', 'Pillai', 'Chatterjee', 'Kaur', 'Thomas', 'Fernandes', 'Rao', 'Mehta',
  'Smith', 'Garcia', 'Müller', 'Chen',
];
const CABINS: Passenger['cabin'][] = ['ECONOMY', 'ECONOMY', 'ECONOMY', 'PREMIUM_ECONOMY', 'BUSINESS'];
const TIERS: Passenger['loyaltyTier'][] = ['NONE', 'NONE', 'SILVER', 'GOLD', 'PLATINUM'];
const CHANNEL_SETS: NotificationChannel[][] = [['sms', 'email'], ['push'], ['email'], ['sms', 'push']];
const PNR_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/** Small deterministic PRNG so seed data is identical on every start. */
function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function buildSeedFlights(date: string = todayUtc()): Flight[] {
  return SEED_FLIGHTS.map((s) => {
    const scheduledDeparture = utcAt(date, s.departure);
    const scheduledArrival = addMinutes(scheduledDeparture, s.durationMin);
    return {
      id: `${s.flightNumber}-${date}`,
      flightNumber: s.flightNumber,
      airline: 'Air India',
      origin: airport(s.origin),
      destination: airport(s.destination),
      scheduledDeparture,
      estimatedDeparture: addMinutes(scheduledDeparture, s.delayMinutes),
      scheduledArrival,
      estimatedArrival: addMinutes(scheduledArrival, s.delayMinutes),
      terminal: 'T3',
      gate: s.gate,
      status: s.status,
      delayMinutes: s.delayMinutes,
      aircraft: { type: s.aircraft, registration: s.registration },
      updatedAt: addMinutes(scheduledDeparture, -120),
    };
  });
}

export function buildSeedPassengers(flights: Flight[], seed = 42): Passenger[] {
  const rand = mulberry32(seed);
  const pick = <T>(items: readonly T[]): T => items[Math.floor(rand() * items.length)] as T;
  const passengers: Passenger[] = [];
  flights.forEach((flight, i) => {
    const count = 3 + (i % 3);
    for (let n = 0; n < count; n++) {
      const first = pick(FIRST_NAMES);
      const last = pick(LAST_NAMES);
      const pnr = Array.from({ length: 6 }, () => pick([...PNR_ALPHABET])).join('');
      passengers.push({
        id: `pax_${flight.flightNumber.replace('-', '')}_${n + 1}`,
        name: `${first} ${last}`,
        pnr,
        flightNumber: flight.flightNumber,
        seat: `${1 + Math.floor(rand() * 40)}${pick(['A', 'B', 'C', 'D', 'E', 'F'])}`,
        cabin: pick(CABINS),
        loyaltyTier: pick(TIERS),
        contact: {
          email: `${first}.${last}`.toLowerCase().replace(/[^a-z.]/g, '') + '@example.com',
          phone: `+91 9${Math.floor(rand() * 1e9).toString().padStart(9, '0')}`,
        },
        notificationPreferences: { channels: pick(CHANNEL_SETS), language: rand() > 0.8 ? 'hi' : 'en' },
      });
    }
  });
  return passengers;
}

function seedEvents(flight: Flight): FlightEvent[] {
  const at = (offset: number) => addMinutes(flight.scheduledDeparture, offset);
  const ev = (type: FlightEvent['type'], message: string, occurredAt: string, n: number): FlightEvent => ({
    id: `evt_${flight.flightNumber.replace('-', '')}_${n}`,
    flightNumber: flight.flightNumber,
    type,
    message,
    occurredAt,
  });
  const events = [ev('STATUS_CHANGED', 'Flight scheduled', at(-24 * 60), 1)];
  if (flight.delayMinutes > 0) {
    events.push(ev('DELAY_UPDATED', `Departure delayed by ${flight.delayMinutes} minutes`, at(-90), 2));
  }
  if (['BOARDING', 'DEPARTED', 'ARRIVED'].includes(flight.status)) {
    events.push(ev('BOARDING_STARTED', `Boarding started at gate ${flight.gate}`, at(flight.delayMinutes - 40), 3));
  }
  if (flight.status === 'DEPARTED') {
    events.push(ev('STATUS_CHANGED', 'Flight departed', at(flight.delayMinutes), 4));
  }
  if (flight.status === 'CANCELLED') {
    events.push(ev('STATUS_CHANGED', 'Flight cancelled', at(-180), 4));
  }
  return events;
}

/** Loads seed data into an empty, fully migrated database. */
export function seedDatabase(db: Database, date: string = todayUtc()): void {
  const flights = buildSeedFlights(date);
  for (const f of flights) {
    table(db, 'flights').set(f.id, f);
    table(db, 'events').push(...seedEvents(f));
  }
  for (const p of buildSeedPassengers(flights)) {
    table(db, 'passengers').set(p.id, p);
  }
}
