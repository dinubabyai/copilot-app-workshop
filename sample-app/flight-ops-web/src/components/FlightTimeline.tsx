import type { FlightEvent, FlightEventType } from '../api/types';
import { formatDateIST, formatTimeIST } from '../utils/time';
import styles from './FlightTimeline.module.css';

const EVENT_LABELS: Record<FlightEventType, string> = {
  STATUS_CHANGED: 'Status update',
  GATE_CHANGED: 'Gate change',
  DELAY_UPDATED: 'Delay update',
  BOARDING_STARTED: 'Boarding',
};

interface FlightTimelineProps {
  events: FlightEvent[];
}

export function FlightTimeline({ events }: FlightTimelineProps) {
  if (events.length === 0) {
    return <p className={styles.empty}>No updates for this flight yet.</p>;
  }

  return (
    <ol className={styles.timeline} aria-label="Flight updates">
      {events.map((event) => (
        <li key={event.id} className={`${styles.event} ${styles[event.type.toLowerCase()] ?? ''}`}>
          <span className={styles.marker} aria-hidden="true" />
          <div>
            <div className={styles.meta}>
              <span className={styles.type}>{EVENT_LABELS[event.type]}</span>
              <time className={styles.time} dateTime={event.occurredAt}>
                {formatDateIST(event.occurredAt)} · {formatTimeIST(event.occurredAt)}
              </time>
            </div>
            <p className={styles.message}>{event.message}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
