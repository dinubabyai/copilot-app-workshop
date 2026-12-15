import type {
  Flight,
  FlightEvent,
  FlightStatus,
  OpsAlert,
  Passenger,
  PassengerNotification,
} from '../domain/types.js';
import { table, type Database } from './database.js';

/** Lower-cases and strips diacritics so "muller" matches "Müller". */
function foldForSearch(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

export interface FlightFilter {
  status?: FlightStatus;
  gate?: string;
  destination?: string;
  q?: string;
}

export class FlightRepository {
  constructor(private readonly db: Database) {}

  list(filter: FlightFilter = {}): Flight[] {
    const q = filter.q?.trim().toLowerCase();
    return [...table(this.db, 'flights').values()]
      .filter((f) => !filter.status || f.status === filter.status)
      .filter((f) => !filter.gate || f.gate === filter.gate)
      .filter((f) => !filter.destination || f.destination.code === filter.destination.toUpperCase())
      .filter(
        (f) =>
          !q ||
          f.flightNumber.toLowerCase().includes(q) ||
          f.destination.city.toLowerCase().includes(q) ||
          f.destination.code.toLowerCase() === q,
      )
      .sort((a, b) => a.scheduledDeparture.localeCompare(b.scheduledDeparture));
  }

  findByNumber(flightNumber: string): Flight | undefined {
    const upper = flightNumber.toUpperCase();
    return [...table(this.db, 'flights').values()].find((f) => f.flightNumber === upper);
  }

  save(flight: Flight): Flight {
    table(this.db, 'flights').set(flight.id, flight);
    return flight;
  }
}

export class PassengerRepository {
  constructor(private readonly db: Database) {}

  byFlight(flightNumber: string): Passenger[] {
    return [...table(this.db, 'passengers').values()]
      .filter((p) => p.flightNumber === flightNumber)
      .sort((a, b) => a.seat.localeCompare(b.seat, 'en', { numeric: true }));
  }

  findByPnr(pnr: string): Passenger | undefined {
    const upper = pnr.toUpperCase();
    return [...table(this.db, 'passengers').values()].find((p) => p.pnr === upper);
  }

  findById(id: string): Passenger | undefined {
    return table(this.db, 'passengers').get(id);
  }

  searchByName(term: string): Passenger[] {
    const t = foldForSearch(term);
    return [...table(this.db, 'passengers').values()].filter((p) => foldForSearch(p.name).includes(t));
  }

  save(passenger: Passenger): Passenger {
    table(this.db, 'passengers').set(passenger.id, passenger);
    return passenger;
  }
}

export class EventRepository {
  constructor(private readonly db: Database) {}

  append(event: FlightEvent): FlightEvent {
    table(this.db, 'events').push(event);
    return event;
  }

  forFlight(flightNumber: string): FlightEvent[] {
    return table(this.db, 'events')
      .filter((e) => e.flightNumber === flightNumber)
      .sort((a, b) => a.occurredAt.localeCompare(b.occurredAt));
  }
}

export class NotificationRepository {
  constructor(private readonly db: Database) {}

  save(n: PassengerNotification): PassengerNotification {
    table(this.db, 'notifications').set(n.id, n);
    return n;
  }

  list(filter: { flightNumber?: string; passengerId?: string } = {}): PassengerNotification[] {
    return [...table(this.db, 'notifications').values()]
      .filter((n) => !filter.flightNumber || n.flightNumber === filter.flightNumber)
      .filter((n) => !filter.passengerId || n.passengerId === filter.passengerId)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }
}

export class OpsAlertRepository {
  constructor(private readonly db: Database) {}

  add(alert: OpsAlert): OpsAlert {
    table(this.db, 'opsAlerts').push(alert);
    return alert;
  }

  forFlight(flightNumber: string): OpsAlert[] {
    return table(this.db, 'opsAlerts').filter((a) => a.flightNumber === flightNumber);
  }

  list(): OpsAlert[] {
    return [...table(this.db, 'opsAlerts')];
  }
}

export interface Repositories {
  flights: FlightRepository;
  passengers: PassengerRepository;
  events: EventRepository;
  notifications: NotificationRepository;
  opsAlerts: OpsAlertRepository;
}

export function createRepositories(db: Database): Repositories {
  return {
    flights: new FlightRepository(db),
    passengers: new PassengerRepository(db),
    events: new EventRepository(db),
    notifications: new NotificationRepository(db),
    opsAlerts: new OpsAlertRepository(db),
  };
}
