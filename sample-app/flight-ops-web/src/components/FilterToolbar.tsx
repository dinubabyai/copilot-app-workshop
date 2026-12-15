import { FLIGHT_STATUSES, type FlightStatus } from '../api/types';
import { EMPTY_FILTERS, type FlightFilters } from '../utils/flightFilters';
import { STATUS_LABELS } from '../utils/status';
import styles from './FilterToolbar.module.css';

interface FilterToolbarProps {
  filters: FlightFilters;
  gates: string[];
  refreshing: boolean;
  onChange: (filters: FlightFilters) => void;
  onRefresh: () => void;
}

function isFlightStatus(value: string): value is FlightStatus {
  return (FLIGHT_STATUSES as readonly string[]).includes(value);
}

export function FilterToolbar({ filters, gates, refreshing, onChange, onRefresh }: FilterToolbarProps) {
  const hasFilters = filters.query !== '' || filters.status !== '' || filters.gate !== '';

  return (
    <div className={styles.toolbar} role="search">
      <div className={styles.searchWrap}>
        <svg className={styles.searchIcon} viewBox="0 0 20 20" aria-hidden="true" focusable="false">
          <circle cx="8.5" cy="8.5" r="6" fill="none" stroke="currentColor" strokeWidth="2" />
          <path d="M13 13l5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <input
          type="search"
          name="q"
          className={styles.input}
          placeholder="Search flight or destination"
          value={filters.query}
          onChange={(e) => onChange({ ...filters, query: e.target.value })}
          autoComplete="off"
        />
      </div>

      <select
        name="status"
        className={styles.select}
        value={filters.status}
        onChange={(e) => {
          const value = e.target.value;
          onChange({ ...filters, status: isFlightStatus(value) ? value : '' });
        }}
      >
        <option value="">All statuses</option>
        {FLIGHT_STATUSES.map((status) => (
          <option key={status} value={status}>
            {STATUS_LABELS[status]}
          </option>
        ))}
      </select>

      <select
        name="gate"
        className={styles.select}
        value={filters.gate}
        onChange={(e) => onChange({ ...filters, gate: e.target.value })}
      >
        <option value="">All gates</option>
        {gates.map((gate) => (
          <option key={gate} value={gate}>
            Gate {gate}
          </option>
        ))}
      </select>

      {hasFilters && (
        <button type="button" className={styles.clear} onClick={() => onChange(EMPTY_FILTERS)}>
          Clear filters
        </button>
      )}

      <button
        type="button"
        className={refreshing ? `${styles.refresh} ${styles.spinning}` : styles.refresh}
        onClick={onRefresh}
        disabled={refreshing}
        data-testid="refresh-button"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 12a9 9 0 1 1-2.64-6.36" />
          <path d="M21 3v6h-6" />
        </svg>
      </button>
    </div>
  );
}
