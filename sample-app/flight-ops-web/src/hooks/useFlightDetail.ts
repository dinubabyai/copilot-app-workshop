import { useEffect, useState } from 'react';
import { NotFoundError, getFlight, getFlightEvents } from '../api/client';
import type { Flight, FlightEvent } from '../api/types';
import { useDataSource } from './useDataSource';

export type FlightDetailState =
  | { status: 'loading' }
  | { status: 'not-found'; flightNumber: string }
  | { status: 'error'; message: string }
  | { status: 'ready'; flight: Flight; events: FlightEvent[] };

export function useFlightDetail(flightNumber: string): FlightDetailState {
  const [state, setState] = useState<{ key: string; value: FlightDetailState } | null>(null);
  const { reportSource } = useDataSource();

  useEffect(() => {
    const controller = new AbortController();
    const settle = (value: FlightDetailState) => {
      if (!controller.signal.aborted) setState({ key: flightNumber, value });
    };

    Promise.all([getFlight(flightNumber, controller.signal), getFlightEvents(flightNumber, controller.signal)])
      .then(([flightResult, eventsResult]) => {
        if (!controller.signal.aborted) reportSource(flightResult.source);
        const events = [...eventsResult.data].sort(
          (a, b) => Date.parse(a.occurredAt) - Date.parse(b.occurredAt),
        );
        settle({ status: 'ready', flight: flightResult.data, events });
      })
      .catch((err: unknown) => {
        if (err instanceof NotFoundError) {
          settle({ status: 'not-found', flightNumber });
        } else {
          settle({ status: 'error', message: err instanceof Error ? err.message : 'Unable to load flight' });
        }
      });

    return () => controller.abort();
  }, [flightNumber, reportSource]);

  return state && state.key === flightNumber ? state.value : { status: 'loading' };
}
