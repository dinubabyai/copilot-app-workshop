import { describe, expect, it } from 'vitest';
import { seedDatabase } from '../src/data/seed.js';
import { createEmptyDatabase, table } from '../src/store/database.js';
import { LATEST_SCHEMA_VERSION, migrateTo } from '../src/store/migrations/index.js';
import { fromSnapshot, toSnapshot } from '../src/store/snapshot.js';

describe('migrations', () => {
  it('migrates an empty database to the latest version', () => {
    const db = createEmptyDatabase();
    expect(migrateTo(db)).toEqual(['up:1_initial', 'up:2_passenger_notification_preferences', 'up:3_ops_alerts']);
    expect(db.schemaVersion).toBe(LATEST_SCHEMA_VERSION);
  });

  it('rolls back and forward without losing passengers', () => {
    const db = createEmptyDatabase();
    migrateTo(db);
    seedDatabase(db, '2026-12-16');
    const before = table(db, 'passengers').size;

    expect(migrateTo(db, 1)).toEqual(['down:3_ops_alerts', 'down:2_passenger_notification_preferences']);
    expect([...table(db, 'passengers').values()][0]).not.toHaveProperty('notificationPreferences');

    migrateTo(db);
    expect(table(db, 'passengers').size).toBe(before);
    expect([...table(db, 'passengers').values()][0]?.notificationPreferences).toEqual({
      channels: ['sms', 'email'],
      language: 'en',
    });
  });

  it('round-trips through a JSON snapshot', () => {
    const db = createEmptyDatabase();
    migrateTo(db);
    seedDatabase(db, '2026-12-16');
    const restored = fromSnapshot(JSON.parse(JSON.stringify(toSnapshot(db))));
    expect(restored.schemaVersion).toBe(db.schemaVersion);
    expect(table(restored, 'flights').size).toBe(20);
  });
});
