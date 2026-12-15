import { Link } from 'react-router-dom';
import type { Flight } from '../api/types';
import { formatTimeIST } from '../utils/time';
import { DelayBadge } from './DelayBadge';
import { StatusPill } from './StatusPill';
import styles from './FlightCard.module.css';

interface FlightCardProps {
  flight: Flight;
}

export function FlightCard({ flight }: FlightCardProps) {
  const isDelayed = flight.delayMinutes > 0 && flight.status !== 'CANCELLED';
  const cardClass = flight.status === 'CANCELLED' ? `${styles.card} ${styles.cancelled}` : styles.card;

  return (
    <li className={styles.item} data-testid="flight-card" data-flight-number={flight.flightNumber}>
      <Link to={`/flights/${encodeURIComponent(flight.flightNumber)}`} className={cardClass}>
        <div className={styles.head}>
          <span className={styles.flightNumber}>{flight.flightNumber}</span>
          <span className={styles.destination}>
            {flight.destination.city}
            <span className={styles.destCode}>{flight.destination.code}</span>
          </span>
          <span className={styles.airport}>{flight.destination.airport}</span>
        </div>

        <dl className={styles.times}>
          <div className={styles.timeBlock}>
            <dt>Scheduled</dt>
            <dd className={isDelayed ? styles.struck : undefined}>{formatTimeIST(flight.scheduledDeparture)}</dd>
          </div>
          <div className={styles.timeBlock}>
            <dt>Estimated</dt>
            <dd className={isDelayed ? styles.late : undefined}>
              {flight.status === 'CANCELLED' ? '—' : formatTimeIST(flight.estimatedDeparture)}
            </dd>
          </div>
        </dl>

        <div className={styles.gateBlock}>
          <span className={styles.gateLabel}>Gate</span>
          <span className={styles.gateNumber} data-testid="gate-number">
            {flight.gate}
          </span>
          <span className={styles.terminal}>Terminal {flight.terminal}</span>
        </div>

        <div className={styles.footer}>
          <StatusPill status={flight.status} />
          <span className={styles.aircraft}>{flight.aircraft.type}</span>
        </div>

        {isDelayed && <DelayBadge delayMinutes={flight.delayMinutes} className={styles.cornerBadge} />}
      </Link>
    </li>
  );
}
