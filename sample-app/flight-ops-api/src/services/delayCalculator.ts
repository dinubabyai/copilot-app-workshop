import type { Flight } from '../domain/types.js';
import { minutesBetween } from '../utils/time.js';

/** Industry-standard (DGCA/IATA) on-time window: departed within 15 minutes of schedule. */
export const ON_TIME_THRESHOLD_MINUTES = 15;

export type DelayCategory = 'ON_TIME' | 'MINOR' | 'SIGNIFICANT' | 'SEVERE';

export function computeDelayMinutes(scheduledIso: string, estimatedIso: string): number {
  return Math.max(0, minutesBetween(scheduledIso, estimatedIso));
}

export function classifyDelay(delayMinutes: number): DelayCategory {
  if (delayMinutes < ON_TIME_THRESHOLD_MINUTES) return 'ON_TIME';
  if (delayMinutes < 60) return 'MINOR';
  if (delayMinutes < 180) return 'SIGNIFICANT';
  return 'SEVERE';
}

export function isOnTime(flight: Flight): boolean {
  return flight.delayMinutes < ON_TIME_THRESHOLD_MINUTES;
}

export interface OnTimeStats {
  total: number;
  onTime: number;
  delayed: number;
  cancelled: number;
  onTimePercentage: number;
  averageDelayMinutes: number;
}

export function computeOnTimeStats(flights: readonly Flight[]): OnTimeStats {
  const total = flights.length;
  const cancelled = flights.filter((f) => f.status === 'CANCELLED').length;
  const onTime = flights.filter(isOnTime).length;
  const delayedFlights = flights.filter((f) => f.status !== 'CANCELLED' && !isOnTime(f));
  const totalDelay = flights.reduce((sum, f) => sum + f.delayMinutes, 0);
  return {
    total,
    onTime,
    delayed: delayedFlights.length,
    cancelled,
    onTimePercentage: total === 0 ? 0 : Math.round((onTime / total) * 1000) / 10,
    averageDelayMinutes: total === 0 ? 0 : Math.round(totalDelay / total),
  };
}
