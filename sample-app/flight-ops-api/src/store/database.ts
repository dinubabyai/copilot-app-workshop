import type {
  Flight,
  FlightEvent,
  OpsAlert,
  Passenger,
  PassengerNotification,
} from '../domain/types.js';

/**
 * In-memory database. Tables are plain maps/arrays so the whole database can be
 * snapshotted to JSON and migrated forward/backward between schema versions.
 */
export interface Tables {
  flights: Map<string, Flight>;
  passengers: Map<string, Passenger>;
  events: FlightEvent[];
  notifications: Map<string, PassengerNotification>;
  opsAlerts: OpsAlert[];
}

export interface Database {
  schemaVersion: number;
  tables: Partial<Tables>;
}

export function createEmptyDatabase(): Database {
  return { schemaVersion: 0, tables: {} };
}

export function table<K extends keyof Tables>(db: Database, name: K): Tables[K] {
  const t = db.tables[name];
  if (!t) throw new Error(`Table "${name}" does not exist at schema version ${db.schemaVersion}`);
  return t as Tables[K];
}
