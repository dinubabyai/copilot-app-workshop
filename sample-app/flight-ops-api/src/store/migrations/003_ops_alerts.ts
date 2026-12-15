import type { Migration } from './types.js';

export const opsAlerts: Migration = {
  version: 3,
  name: 'ops_alerts',
  up(db) {
    db.tables.opsAlerts = [];
  },
  down(db) {
    delete db.tables.opsAlerts;
  },
};
