import type {
  NotificationChannel,
  Passenger,
  PassengerNotification,
} from '../domain/types.js';
import type { NotificationRepository } from '../store/repositories.js';
import { newId } from '../utils/ids.js';
import type { Logger } from '../utils/logger.js';
import type { ChannelSenders } from './notificationChannels.js';

export interface NotificationQueueOptions {
  maxAttempts?: number;
  /** Random dispatch jitter (ms) so a gate change for a full A350 doesn't hit the SMS gateway at once. */
  jitterMs?: number;
  retryBackoffMs?: number;
  now?: () => Date;
}

export interface EnqueueInput {
  passenger: Passenger;
  flightNumber: string;
  kind: PassengerNotification['kind'];
  message: string;
}

/**
 * In-memory outbound notification queue. Each passenger notification is fanned
 * out to the passenger's preferred channels and dispatched asynchronously with
 * retries. Use `drain()` to wait for all in-flight deliveries.
 */
export class NotificationQueue {
  private readonly inFlight = new Set<Promise<void>>();
  private readonly maxAttempts: number;
  private readonly jitterMs: number;
  private readonly retryBackoffMs: number;
  private readonly now: () => Date;

  constructor(
    private readonly repo: NotificationRepository,
    private readonly senders: ChannelSenders,
    private readonly logger: Logger,
    options: NotificationQueueOptions = {},
  ) {
    this.maxAttempts = options.maxAttempts ?? 3;
    this.jitterMs = options.jitterMs ?? 25;
    this.retryBackoffMs = options.retryBackoffMs ?? 50;
    this.now = options.now ?? (() => new Date());
  }

  enqueue(input: EnqueueInput): PassengerNotification[] {
    return input.passenger.notificationPreferences.channels.map((channel) => {
      const notification = this.repo.save({
        id: newId('ntf'),
        passengerId: input.passenger.id,
        flightNumber: input.flightNumber,
        channel,
        kind: input.kind,
        message: input.message,
        status: 'QUEUED',
        attempts: 0,
        createdAt: this.now().toISOString(),
      });
      this.track(this.dispatch(notification, input.passenger, channel));
      return notification;
    });
  }

  get pending(): number {
    return this.inFlight.size;
  }

  async drain(): Promise<void> {
    while (this.inFlight.size > 0) {
      await Promise.allSettled([...this.inFlight]);
    }
  }

  private track(p: Promise<void>): void {
    this.inFlight.add(p);
    void p.finally(() => this.inFlight.delete(p));
  }

  private async dispatch(
    notification: PassengerNotification,
    passenger: Passenger,
    channel: NotificationChannel,
  ): Promise<void> {
    await sleep(Math.random() * this.jitterMs);
    while (notification.attempts < this.maxAttempts) {
      notification.attempts += 1;
      try {
        await this.senders[channel]({ passenger, message: notification.message });
        notification.status = 'SENT';
        notification.sentAt = this.now().toISOString();
        this.repo.save(notification);
        return;
      } catch (err) {
        this.logger.warn('notification.retry', {
          notificationId: notification.id,
          channel,
          attempt: notification.attempts,
          error: err instanceof Error ? err.message : String(err),
        });
        await sleep(this.retryBackoffMs * notification.attempts);
      }
    }
    notification.status = 'FAILED';
    this.repo.save(notification);
    this.logger.error('notification.failed', { notificationId: notification.id, channel });
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
