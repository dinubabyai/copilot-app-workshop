import { useId, useState, type FormEvent } from 'react';
import { NotFoundError, getFlight } from '../api/client';
import type { Flight } from '../api/types';
import { FlightCard } from '../components/FlightCard';
import { StateMessage } from '../components/StateMessage';
import { normaliseFlightNumber } from '../utils/flightFilters';
import { validateTrackForm, type FormErrors } from '../utils/trackValidation';
import { formatDateIST, toISTDateKey } from '../utils/time';
import styles from './TrackFlight.module.css';

type LookupState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'found'; flight: Flight }
  | { status: 'not-found'; message: string }
  | { status: 'error'; message: string };

export function TrackFlight() {
  const ids = useId();
  const flightId = `${ids}-flight`;
  const flightHintId = `${ids}-flight-hint`;
  const flightErrorId = `${ids}-flight-error`;
  const dateErrorId = `${ids}-date-error`;

  const [flightNumber, setFlightNumber] = useState('');
  const [travelDate, setTravelDate] = useState(() => toISTDateKey(new Date()));
  const [errors, setErrors] = useState<FormErrors>({});
  const [lookup, setLookup] = useState<LookupState>({ status: 'idle' });

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = validateTrackForm(flightNumber, travelDate);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setLookup({ status: 'idle' });
      return;
    }

    const normalised = normaliseFlightNumber(flightNumber);
    setLookup({ status: 'loading' });
    try {
      const { data: flight } = await getFlight(normalised);
      if (toISTDateKey(flight.scheduledDeparture) !== travelDate) {
        setLookup({
          status: 'not-found',
          message: `${normalised} isn't scheduled on ${formatDateIST(`${travelDate}T12:00:00Z`)}. It next departs on ${formatDateIST(flight.scheduledDeparture)}.`,
        });
        return;
      }
      setLookup({ status: 'found', flight });
    } catch (err) {
      if (err instanceof NotFoundError) {
        setLookup({
          status: 'not-found',
          message: `We couldn't find ${normalised} in today's schedule. Check the number on your booking confirmation.`,
        });
      } else {
        setLookup({ status: 'error', message: 'Flight status is temporarily unavailable. Please try again shortly.' });
      }
    }
  }

  return (
    <div className={styles.wrap}>
      <h1 className={styles.title}>Track a flight</h1>
      <p className={styles.intro}>Get live departure status, gate and delay information for any Air India flight.</p>

      <form className={styles.form} onSubmit={handleSubmit} noValidate aria-label="Track a flight">
        <div className={styles.field}>
          <label htmlFor={flightId} className={styles.fieldLabel}>
            Flight number
          </label>
          <input
            id={flightId}
            name="flightNumber"
            className={styles.input}
            value={flightNumber}
            onChange={(e) => setFlightNumber(e.target.value)}
            placeholder="AI-503"
            autoComplete="off"
            autoCapitalize="characters"
            aria-invalid={errors.flightNumber ? true : undefined}
            aria-describedby={errors.flightNumber ? flightErrorId : flightHintId}
          />
          {errors.flightNumber ? (
            <span id={flightErrorId} className={styles.error} role="alert">
              {errors.flightNumber}
            </span>
          ) : (
            <span id={flightHintId} className={styles.hint}>
              e.g. AI-503 or AI-2803
            </span>
          )}
        </div>

        <div className={styles.field}>
          <span className={styles.fieldLabel}>Travel date</span>
          <input
            type="date"
            name="travelDate"
            className={styles.input}
            value={travelDate}
            onChange={(e) => setTravelDate(e.target.value)}
            aria-invalid={errors.travelDate ? true : undefined}
            aria-describedby={errors.travelDate ? dateErrorId : undefined}
          />
          {errors.travelDate && (
            <span id={dateErrorId} className={styles.error} role="alert">
              {errors.travelDate}
            </span>
          )}
        </div>

        <div className={styles.actions}>
          <button type="submit" className={styles.submit} disabled={lookup.status === 'loading'}>
            {lookup.status === 'loading' ? 'Searching…' : 'Track flight'}
          </button>
        </div>
      </form>

      <div className={styles.result} aria-live="polite">
        {lookup.status === 'found' && (
          <ul className={styles.resultList} aria-label="Search result">
            <FlightCard flight={lookup.flight} />
          </ul>
        )}
        {lookup.status === 'not-found' && <StateMessage title="No matching flight">{lookup.message}</StateMessage>}
        {lookup.status === 'error' && (
          <StateMessage variant="error" title="Something went wrong">
            {lookup.message}
          </StateMessage>
        )}
      </div>
    </div>
  );
}
