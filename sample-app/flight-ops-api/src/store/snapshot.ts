import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import type { Database, Tables } from './database.js';

interface Snapshot {
  schemaVersion: number;
  tables: Record<string, unknown>;
}

const MAP_TABLES = new Set<keyof Tables>(['flights', 'passengers', 'notifications']);

export function toSnapshot(db: Database): Snapshot {
  const tables: Record<string, unknown> = {};
  for (const [name, value] of Object.entries(db.tables)) {
    tables[name] = value instanceof Map ? [...value.values()] : value;
  }
  return { schemaVersion: db.schemaVersion, tables };
}

export function fromSnapshot(snapshot: Snapshot): Database {
  const tables: Record<string, unknown> = {};
  for (const [name, value] of Object.entries(snapshot.tables)) {
    tables[name] = MAP_TABLES.has(name as keyof Tables)
      ? new Map((value as { id: string }[]).map((r) => [r.id, r]))
      : value;
  }
  return { schemaVersion: snapshot.schemaVersion, tables: tables as Database['tables'] };
}

export function saveSnapshot(db: Database, file: string): void {
  writeFileSync(file, JSON.stringify(toSnapshot(db), null, 2));
}

export function loadSnapshot(file: string): Database | undefined {
  if (!existsSync(file)) return undefined;
  return fromSnapshot(JSON.parse(readFileSync(file, 'utf8')) as Snapshot);
}
