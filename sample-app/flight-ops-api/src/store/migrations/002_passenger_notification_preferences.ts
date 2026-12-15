import type { Passenger } from '../../domain/types.js';
import { table } from '../database.js';
import type { Migration } from './types.js';

type LegacyPassenger = Omit<Passenger, 'notificationPreferences'> &
  Partial<Pick<Passenger, 'notificationPreferences'>>;

/** Adds notificationPreferences to every passenger, backfilling a sensible default. */
export const passengerNotificationPreferences: Migration = {
  version: 2,
  name: 'passenger_notification_preferences',
  up(db) {
    const passengers = table(db, 'passengers') as Map<string, LegacyPassenger>;
    for (const p of passengers.values()) {
      p.notificationPreferences ??= { channels: ['sms', 'email'], language: 'en' };
    }
  },
  down(db) {
    const passengers = table(db, 'passengers') as Map<string, LegacyPassenger>;
    for (const p of passengers.values()) {
      delete p.notificationPreferences;
    }
  },
};
