import { useCallback, useEffect, useRef, useState } from 'react';
import { getFlights, getOnTimeStats } from '../api/client';
import type { DataSource, Flight, OnTimeStats } from '../api/types';
import { sortByDeparture } from '../utils/flightFilters';
import { useDataSource } from './useDataSource';

export const DEFAULT_POLL_INTERVAL_MS = 30_000;

export interface UseFlightsResult {
  flights: Flight[];
  stats: OnTimeStats | null;
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  source: DataSource | null;
  refresh: () => void;
}

interface BoardSnapshot {
  flights: Flight[];
  stats: OnTimeStats;
  source: DataSource;
}

async function fetchBoard(signal: AbortSignal): Promise<BoardSnapshot> {
  const [flightResult, statsResult] = await Promise.all([getFlights({}, signal), getOnTimeStats(signal)]);
  return {
    flights: sortByDeparture(flightResult.data),
    stats: statsResult.data,
    source: flightResult.source,
  };
}

export function useFlights(pollIntervalMs: number = DEFAULT_POLL_INTERVAL_MS): UseFlightsResult {
  const [flights, setFlights] = useState<Flight[]>([]);
  const [stats, setStats] = useState<OnTimeStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [source, setSource] = useState<DataSource | null>(null);
  const { reportSource } = useDataSource();
  const inFlight = useRef<AbortController | null>(null);

  const load = useCallback((): Promise<void> => {
    inFlight.current?.abort();
    const controller = new AbortController();
    inFlight.current = controller;

    return fetchBoard(controller.signal).then(
      (snapshot) => {
        if (controller.signal.aborted) return;
        setFlights(snapshot.flights);
        setStats(snapshot.stats);
        setSource(snapshot.source);
        reportSource(snapshot.source);
        setError(null);
        setLoading(false);
        setRefreshing(false);
      },
      (err: unknown) => {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : 'Unable to load flights');
        setLoading(false);
        setRefreshing(false);
      },
    );
  }, [reportSource]);

  const refresh = useCallback(() => {
    setRefreshing(true);
    void load();
  }, [load]);

  useEffect(() => {
    void load();
    const timer = pollIntervalMs > 0 ? setInterval(() => void load(), pollIntervalMs) : undefined;
    return () => {
      clearInterval(timer);
      inFlight.current?.abort();
    };
  }, [load, pollIntervalMs]);

  return { flights, stats, loading, refreshing, error, source, refresh };
}
