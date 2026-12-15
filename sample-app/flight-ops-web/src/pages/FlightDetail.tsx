import { Link, useParams } from 'react-router-dom';
import { DelayBadge } from '../components/DelayBadge';
import { FlightTimeline } from '../components/FlightTimeline';
import { StateMessage } from '../components/StateMessage';
import { StatusPill } from '../components/StatusPill';
import { useFlightDetail } from '../hooks/useFlightDetail';
import { formatDateIST, formatDuration, formatTimeIST, minutesBetween } from '../utils/time';
import styles from './FlightDetail.module.css';

export function FlightDetail() {
  const { flightNumber = '' } = useParams();
  const normalised = decodeURIComponent(flightNumber).toUpperCase();
  const state = useFlightDetail(normalised);

  const backLink = (
    <Link to="/" className={styles.back}>
      <span aria-hidden="true">←</span> All departures
    </Link>
  );

  if (state.status === 'loading') {
    return (
      <>
        {backLink}
        <StateMessage variant="loading" title={`Loading ${normalised}…`} />
      </>
    );
  }

  if (state.status === 'not-found') {
    return (
      <>
        {backLink}
        <h1 className="visually-hidden">Flight not found</h1>
        <StateMessage
          title={`We couldn't find flight ${state.flightNumber}`}
          action={
            <Link to="/track" className="button-primary">
              Track a different flight
            </Link>
          }
        >
          Check the flight number on your booking confirmation. Air India flight numbers look like AI-503.
        </StateMessage>
      </>
    );
  }

  if (state.status === 'error') {
    return (
      <>
        {backLink}
        <StateMessage variant="error" title="Something went wrong">
          {state.message}
        </StateMessage>
      </>
    );
  }

  const { flight, events } = state;
  const isDelayed = flight.delayMinutes > 0 && flight.status !== 'CANCELLED';
  const duration = minutesBetween(flight.scheduledDeparture, flight.scheduledArrival);

  return (
    <>
      {backLink}
      <section className={styles.hero} aria-labelledby="flight-heading">
        <div className={styles.heroTop}>
          <h1 id="flight-heading" className={styles.flightNumber}>
            {flight.flightNumber}
          </h1>
          <StatusPill status={flight.status} size="large" />
          {isDelayed && <DelayBadge delayMinutes={flight.delayMinutes} />}
        </div>
        <div className={styles.route}>
          <div className={styles.place}>
            <span className={styles.code}>{flight.origin.code}</span>
            <span className={styles.city}>{flight.origin.city}</span>
            <span className={styles.airportName}>{flight.origin.airport}</span>
          </div>
          <div>
            <svg className={styles.plane} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path
                fill="currentColor"
                d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z"
                transform="rotate(90 12 12)"
              />
            </svg>
            <span className={styles.duration}>{formatDuration(duration)}</span>
          </div>
          <div className={`${styles.place} ${styles.placeEnd}`}>
            <span className={styles.code}>{flight.destination.code}</span>
            <span className={styles.city}>{flight.destination.city}</span>
            <span className={styles.airportName}>{flight.destination.airport}</span>
          </div>
        </div>
      </section>

      <div className={styles.grid}>
        <section className={styles.panel} aria-labelledby="details-heading">
          <h2 id="details-heading" className={styles.panelTitle}>
            Flight details · {formatDateIST(flight.scheduledDeparture)}
          </h2>
          <dl className={styles.facts}>
            <div>
              <dt>Scheduled departure</dt>
              <dd>{formatTimeIST(flight.scheduledDeparture)}</dd>
            </div>
            <div>
              <dt>Estimated departure</dt>
              <dd className={isDelayed ? styles.late : undefined} data-testid="estimated-departure">
                {flight.status === 'CANCELLED' ? 'Cancelled' : formatTimeIST(flight.estimatedDeparture)}
              </dd>
            </div>
            <div>
              <dt>Scheduled arrival</dt>
              <dd>{formatTimeIST(flight.scheduledArrival)}</dd>
            </div>
            <div>
              <dt>Estimated arrival</dt>
              <dd className={isDelayed ? styles.late : undefined}>
                {flight.status === 'CANCELLED' ? '—' : formatTimeIST(flight.estimatedArrival)}
              </dd>
            </div>
            <div>
              <dt>Gate</dt>
              <dd data-testid="detail-gate">{flight.gate}</dd>
            </div>
            <div>
              <dt>Terminal</dt>
              <dd>{flight.terminal}</dd>
            </div>
            <div>
              <dt>Aircraft</dt>
              <dd>{flight.aircraft.type}</dd>
            </div>
            <div>
              <dt>Registration</dt>
              <dd>{flight.aircraft.registration}</dd>
            </div>
          </dl>
        </section>

        <section className={styles.panel} aria-labelledby="timeline-heading">
          <h2 id="timeline-heading" className={styles.panelTitle}>
            Latest updates
          </h2>
          <FlightTimeline events={events} />
        </section>
      </div>
    </>
  );
}
