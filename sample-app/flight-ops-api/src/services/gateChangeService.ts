import type { Flight, PassengerNotification } from '../domain/types.js';
import type { Repositories } from '../store/repositories.js';
import { badRequest, conflict, notFound } from '../utils/errors.js';
import { newId } from '../utils/ids.js';
import type { Logger } from '../utils/logger.js';
import { formatIst, minutesBetween } from '../utils/time.js';
import { isKnownGate } from './gates.js';
import type { NotificationQueue } from './notificationQueue.js';

/** Two departures can't share a gate if their estimated departures are closer than this. */
export const GATE_TURNAROUND_MINUTES = 45;

export interface GateChangeResult {
  flight: Flight;
  previousGate: string;
  notifications: PassengerNotification[];
}

export class GateChangeService {
  constructor(
    private readonly repos: Repositories,
    private readonly queue: NotificationQueue,
    private readonly logger: Logger,
    private readonly now: () => Date = () => new Date(),
  ) {}

  findConflicts(flight: Flight, gate: string): Flight[] {
    return this.repos.flights
      .list({ gate })
      .filter((other) => other.id !== flight.id)
      .filter((other) => !['DEPARTED', 'CANCELLED', 'ARRIVED'].includes(other.status))
      .filter(
        (other) =>
          Math.abs(minutesBetween(other.estimatedDeparture, flight.estimatedDeparture)) <
          GATE_TURNAROUND_MINUTES,
      );
  }

  changeGate(flightNumber: string, newGate: string, options: { force?: boolean } = {}): GateChangeResult {
    const flight = this.repos.flights.findByNumber(flightNumber);
    if (!flight) throw notFound(`Flight ${flightNumber}`);
    if (!isKnownGate(newGate)) throw badRequest(`Unknown gate ${newGate}`);
    if (['DEPARTED', 'ARRIVED', 'CANCELLED'].includes(flight.status)) {
      throw conflict(`Cannot change gate for a ${flight.status.toLowerCase()} flight`);
    }
    if (flight.gate === newGate) {
      return { flight, previousGate: newGate, notifications: [] };
    }

    const conflicts = this.findConflicts(flight, newGate);
    if (conflicts.length > 0 && !options.force) {
      throw conflict(
        `Gate ${newGate} is occupied by ${conflicts.map((c) => c.flightNumber).join(', ')} within ${GATE_TURNAROUND_MINUTES} minutes`,
      );
    }

    const previousGate = flight.gate;
    const updated: Flight = { ...flight, gate: newGate, updatedAt: this.now().toISOString() };
    this.repos.flights.save(updated);
    this.repos.events.append({
      id: newId('evt'),
      flightNumber: flight.flightNumber,
      type: 'GATE_CHANGED',
      message: `Gate changed from ${previousGate} to ${newGate}`,
      occurredAt: updated.updatedAt,
    });

    const message = `Gate change for ${flight.flightNumber} to ${flight.destination.city}: now departing from gate ${newGate} (was ${previousGate}) at ${formatIst(updated.estimatedDeparture)}.`;
    const notifications = this.repos.passengers
      .byFlight(flight.flightNumber)
      .flatMap((passenger) =>
        this.queue.enqueue({ passenger, flightNumber: flight.flightNumber, kind: 'GATE_CHANGE', message }),
      );

    this.logger.info('gate.changed', {
      flightNumber: flight.flightNumber,
      previousGate,
      newGate,
      notificationsQueued: notifications.length,
      forced: Boolean(options.force && conflicts.length > 0),
    });
    return { flight: updated, previousGate, notifications };
  }
}
