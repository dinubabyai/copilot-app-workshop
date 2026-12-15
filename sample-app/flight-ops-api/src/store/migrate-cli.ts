import { createEmptyDatabase } from './database.js';
import { LATEST_SCHEMA_VERSION, migrateTo } from './migrations/index.js';
import { loadSnapshot, saveSnapshot } from './snapshot.js';
import { seedDatabase } from '../data/seed.js';

/**
 * Usage: npm run db:migrate -- <snapshot.json> [targetVersion]
 * Creates a seeded snapshot if the file doesn't exist, then migrates it up or down.
 */
const [file, target] = process.argv.slice(2);
if (!file) {
  process.stderr.write('Usage: npm run db:migrate -- <snapshot.json> [targetVersion]\n');
  process.exit(1);
}

let db = loadSnapshot(file);
if (!db) {
  db = createEmptyDatabase();
  migrateTo(db);
  seedDatabase(db);
}
const applied = migrateTo(db, target === undefined ? LATEST_SCHEMA_VERSION : Number(target));
saveSnapshot(db, file);
process.stdout.write(`${JSON.stringify({ file, schemaVersion: db.schemaVersion, applied })}\n`);
