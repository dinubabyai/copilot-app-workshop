import type { Migration } from './types.js';

export const initial: Migration = {
  version: 1,
  name: 'initial',
  up(db) {
    db.tables.flights = new Map();
    db.tables.passengers = new Map();
    db.tables.events = [];
    db.tables.notifications = new Map();
  },
  down(db) {
    delete db.tables.flights;
    delete db.tables.passengers;
    delete db.tables.events;
    delete db.tables.notifications;
  },
};
