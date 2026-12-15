import type { Database } from '../database.js';
import { initial } from './001_initial.js';
import { passengerNotificationPreferences } from './002_passenger_notification_preferences.js';
import { opsAlerts } from './003_ops_alerts.js';
import type { Migration } from './types.js';

export const MIGRATIONS: readonly Migration[] = [initial, passengerNotificationPreferences, opsAlerts];

export const LATEST_SCHEMA_VERSION = MIGRATIONS.at(-1)?.version ?? 0;

/** Migrates the database up or down to the target version, one step at a time. */
export function migrateTo(
  db: Database,
  target: number = LATEST_SCHEMA_VERSION,
  migrations: readonly Migration[] = MIGRATIONS,
): string[] {
  const applied: string[] = [];
  if (target > db.schemaVersion) {
    for (const m of migrations) {
      if (m.version > db.schemaVersion && m.version <= target) {
        m.up(db);
        db.schemaVersion = m.version;
        applied.push(`up:${m.version}_${m.name}`);
      }
    }
  } else if (target < db.schemaVersion) {
    for (const m of [...migrations].reverse()) {
      if (m.version <= db.schemaVersion && m.version > target) {
        m.down(db);
        db.schemaVersion = m.version - 1;
        applied.push(`down:${m.version}_${m.name}`);
      }
    }
  }
  return applied;
}

export type { Migration };
