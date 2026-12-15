import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FLIGHT_STATUSES, type FlightStatus } from '../api/types';
import { FilterToolbar } from '../components/FilterToolbar';
import { FlightCard } from '../components/FlightCard';
import { StateMessage } from '../components/StateMessage';
import { StatsBar } from '../components/StatsBar';
import { useFlights } from '../hooks/useFlights';
import { EMPTY_FILTERS, filterFlights, uniqueGates, type FlightFilters } from '../utils/flightFilters';
import styles from './DeparturesBoard.module.css';

function readFilters(params: URLSearchParams): FlightFilters {
  const status = params.get('status') ?? '';
  return {
    query: params.get('q') ?? '',
    status: (FLIGHT_STATUSES as readonly string[]).includes(status) ? (status as FlightStatus) : '',
    gate: params.get('gate') ?? '',
  };
}

function writeFilters(filters: FlightFilters): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.query) params.set('q', filters.query);
  if (filters.status) params.set('status', filters.status);
  if (filters.gate) params.set('gate', filters.gate);
  return params;
}

export function DeparturesBoard() {
  const { flights, stats, loading, refreshing, error, refresh } = useFlights();
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = useMemo(() => readFilters(searchParams), [searchParams]);
  const gates = useMemo(() => uniqueGates(flights), [flights]);
  const visible = useMemo(() => filterFlights(flights, filters), [flights, filters]);

  const updateFilters = (next: FlightFilters) => setSearchParams(writeFilters(next), { replace: true });

  return (
    <>
      <div className={styles.heading}>
        <div>
          <h1 className={styles.title}>Departures</h1>
          <p className={styles.subtitle}>New Delhi (DEL) · Indira Gandhi International · Terminal 3</p>
        </div>
      </div>

      <StatsBar stats={stats} />

      <FilterToolbar
        filters={filters}
        gates={gates}
        refreshing={refreshing}
        onChange={updateFilters}
        onRefresh={refresh}
      />

      {loading ? (
        <StateMessage variant="loading" title="Loading departures…" />
      ) : error && flights.length === 0 ? (
        <StateMessage
          variant="error"
          title="We couldn't load departures"
          action={
            <button type="button" className="button-primary" onClick={refresh}>
              Try again
            </button>
          }
        >
          {error}
        </StateMessage>
      ) : (
        <>
          <p className={styles.count} aria-live="polite" data-testid="results-count">
            Showing {visible.length} of {flights.length} flights
          </p>
          {visible.length === 0 ? (
            <StateMessage
              title="No flights match your filters"
              action={
                <button type="button" className="button-primary" onClick={() => updateFilters(EMPTY_FILTERS)}>
                  Clear filters
                </button>
              }
            >
              Try a different flight number, destination or gate.
            </StateMessage>
          ) : (
            <ul className={styles.grid} aria-label="Departures">
              {visible.map((flight) => (
                <FlightCard key={flight.id} flight={flight} />
              ))}
            </ul>
          )}
        </>
      )}
    </>
  );
}
