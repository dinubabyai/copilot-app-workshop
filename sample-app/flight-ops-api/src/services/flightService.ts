import type { Flight, FlightEvent, FlightStatus, OpsAlert } from '../domain/types.js';
import type { FlightFilter, Repositories } from '../store/repositories.js';
import { conflict, notFound } from '../utils/errors.js';
import { newId } from '../utils/ids.js';
import type { Logger } from '../utils/logger.js';
import { addMinutes, minutesBetween } from '../utils/time.js';
import { computeOnTimeStats, type OnTimeStats } from './delayCalculator.js';
import type { NotificationQueue } from './notificationQueue.js';

const ALLOWED_TRANSITIONS: Record<FlightStatus, FlightStatus[]> = {
  SCHEDULED: ['BOARDING', 'DELAYED', 'CANCELLED'],
  DELAYED: ['DELAYED', 'BOARDING', 'CANCELLED'],
  BOARDING: ['DEPARTED', 'DELAYED'],
  DEPARTED: ['ARRIVED'],
  CANCELLED: [],
  ARRIVED: [],
};

export interface StatusUpdate {
  status: FlightStatus;
  delayMinutes?: number;
}

export class FlightService {
  constructor(
    private readonly repos: Repositories,
    private readonly queue: NotificationQueue,
    private readonly logger: Logger,
    private readonly now: () => Date = () => new Date(),
  ) {}

  list(filter: FlightFilter = {}): Flight[] {
    return this.repos.flights.list(filter);
  }

  get(flightNumber: string): Flight {
    const flight = this.repos.flights.findByNumber(flightNumber);
    if (!flight) throw notFound(`Flight ${flightNumber}`);
    return flight;
  }

  events(flightNumber: string): FlightEvent[] {
    return this.repos.events.forFlight(this.get(flightNumber).flightNumber);
  }

  onTimeStats(): OnTimeStats {
    return computeOnTimeStats(this.repos.flights.list());
  }

  updateStatus(flightNumber: string, update: StatusUpdate): Flight {
    const flight = this.get(flightNumber);
    if (!ALLOWED_TRANSITIONS[flight.status].includes(update.status)) {
      throw conflict(`Cannot move ${flight.flightNumber} from ${flight.status} to ${update.status}`);
    }

    const nowIso = this.now().toISOString();
    const delayMinutes =
      update.status === 'DELAYED' ? (update.delayMinutes ?? flight.delayMinutes) : flight.delayMinutes;
    const updated: Flight = {
      ...flight,
      status: update.status,
      delayMinutes,
      estimatedDeparture: addMinutes(flight.scheduledDeparture, delayMinutes),
      estimatedArrival: addMinutes(flight.scheduledArrival, delayMinutes),
      updatedAt: nowIso,
    };
    this.repos.flights.save(updated);

    if (updated.status !== flight.status) {
      this.repos.events.append({
        id: newId('evt'),
        flightNumber: flight.flightNumber,
        type: updated.status === 'BOARDING' ? 'BOARDING_STARTED' : 'STATUS_CHANGED',
        message:
          updated.status === 'BOARDING'
            ? `Boarding started at gate ${updated.gate}`
            : `Status changed from ${flight.status} to ${updated.status}`,
        occurredAt: nowIso,
      });
    }

    // Delay handling: record the delay and alert operations.
    if (updated.status === 'DELAYED' && updated.delayMinutes !== flight.delayMinutes) {
      this.repos.events.append({
        id: newId('evt'),
        flightNumber: flight.flightNumber,
        type: 'DELAY_UPDATED',
        message: `Departure delayed by ${updated.delayMinutes} minutes`,
        occurredAt: nowIso,
      });

      let severity: OpsAlert['severity'] = 'INFO';
      let target: OpsAlert['target'] = 'ops-channel';
      if (updated.delayMinutes >= 120) {
        severity = 'CRITICAL';
        target = 'duty-manager';
      } else if (updated.delayMinutes >= 60) {
        severity = 'WARNING';
        if (flight.destination.code.length === 3 && updated.aircraft.type.startsWith('B777')) {
          // Long-haul widebody delays affect crew duty time; escalate.
          target = 'duty-manager';
        }
      }

      const recent = this.repos.opsAlerts
        .forFlight(flight.flightNumber)
        .filter((a) => minutesBetween(a.createdAt, nowIso) < 10 && a.severity === severity);
      if (recent.length === 0) {
        const alert: OpsAlert = {
          id: newId('alr'),
          flightNumber: flight.flightNumber,
          severity,
          target,
          message:
            `${flight.flightNumber} ${flight.origin.code}-${flight.destination.code} delayed ` +
            `${updated.delayMinutes} min (was ${flight.delayMinutes}). New ETD ${updated.estimatedDeparture.slice(11, 16)} UTC, gate ${updated.gate}.`,
          createdAt: nowIso,
        };
        this.repos.opsAlerts.add(alert);
        this.logger.warn('ops.delay_alert', {
          flightNumber: flight.flightNumber,
          severity,
          target,
          delayMinutes: updated.delayMinutes,
        });
      } else {
        this.logger.debug('ops.delay_alert_suppressed', { flightNumber: flight.flightNumber, severity });
      }
    }

    if (updated.status === 'CANCELLED') {
      const message = `We're sorry: ${flight.flightNumber} to ${flight.destination.city} has been cancelled. Our team will contact you to rebook.`;
      for (const passenger of this.repos.passengers.byFlight(flight.flightNumber)) {
        this.queue.enqueue({ passenger, flightNumber: flight.flightNumber, kind: 'CANCELLATION', message });
      }
    }

    this.logger.info('flight.status_updated', {
      flightNumber: flight.flightNumber,
      from: flight.status,
      to: updated.status,
      delayMinutes: updated.delayMinutes,
    });
    return updated;
  }
}
