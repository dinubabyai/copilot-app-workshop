import {
  buildMockEvents,
  buildMockFlights,
  computeOnTimeStats,
  findMockFlight,
  queryMockFlights,
} from './mockData';
import type {
  ApiErrorBody,
  Flight,
  FlightEvent,
  FlightListResponse,
  FlightQuery,
  OnTimeStats,
  Sourced,
} from './types';

export const API_BASE = '/api';
const REQUEST_TIMEOUT_MS = 8_000;

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

export class NotFoundError extends ApiError {
  constructor(message: string) {
    super(404, 'NOT_FOUND', message);
    this.name = 'NotFoundError';
  }
}

/** Raised internally when the API cannot be reached; triggers the mock fallback. */
class ApiUnavailableError extends Error {
  constructor(reason: string) {
    super(reason);
    this.name = 'ApiUnavailableError';
  }
}

function isApiErrorBody(value: unknown): value is ApiErrorBody {
  if (typeof value !== 'object' || value === null || !('error' in value)) return false;
  const error = (value as { error: unknown }).error;
  return typeof error === 'object' && error !== null && 'message' in error;
}

function buildQueryString(query: FlightQuery): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (typeof value === 'string' && value.trim() !== '') params.set(key, value.trim());
  }
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

async function request<T>(path: string, signal?: AbortSignal): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  const forwardAbort = () => controller.abort();
  signal?.addEventListener('abort', forwardAbort);

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
  } catch (err) {
    if (signal?.aborted) throw err;
    throw new ApiUnavailableError(err instanceof Error ? err.message : 'Network error');
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener('abort', forwardAbort);
  }

  if (response.status >= 500) {
    throw new ApiUnavailableError(`Upstream responded with ${response.status}`);
  }

  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new ApiUnavailableError('Response was not valid JSON');
  }

  if (!response.ok) {
    const message = isApiErrorBody(body) ? body.error.message : `Request failed (${response.status})`;
    const code = isApiErrorBody(body) ? body.error.code : 'HTTP_ERROR';
    if (response.status === 404) throw new NotFoundError(message);
    throw new ApiError(response.status, code, message);
  }

  return body as T;
}

async function withFallback<T>(
  live: () => Promise<T>,
  mock: () => T,
): Promise<Sourced<T>> {
  try {
    return { data: await live(), source: 'api' };
  } catch (err) {
    if (err instanceof ApiUnavailableError) {
      return { data: mock(), source: 'mock' };
    }
    throw err;
  }
}

function requireMockFlight(flightNumber: string): Flight {
  const flight = findMockFlight(flightNumber);
  if (!flight) throw new NotFoundError(`Flight ${flightNumber} was not found`);
  return flight;
}

export function getFlights(query: FlightQuery = {}, signal?: AbortSignal): Promise<Sourced<Flight[]>> {
  return withFallback(
    async () => (await request<FlightListResponse>(`/flights${buildQueryString(query)}`, signal)).data,
    () => queryMockFlights(query),
  );
}

export function getFlight(flightNumber: string, signal?: AbortSignal): Promise<Sourced<Flight>> {
  const id = encodeURIComponent(flightNumber);
  return withFallback(
    async () => (await request<{ data: Flight }>(`/flights/${id}`, signal)).data,
    () => requireMockFlight(flightNumber),
  );
}

export function getFlightEvents(flightNumber: string, signal?: AbortSignal): Promise<Sourced<FlightEvent[]>> {
  const id = encodeURIComponent(flightNumber);
  return withFallback(
    async () => (await request<{ data: FlightEvent[] }>(`/flights/${id}/events`, signal)).data,
    () => buildMockEvents(requireMockFlight(flightNumber)),
  );
}

export function getOnTimeStats(signal?: AbortSignal): Promise<Sourced<OnTimeStats>> {
  return withFallback(
    async () => (await request<{ data: OnTimeStats }>('/stats/on-time', signal)).data,
    () => computeOnTimeStats(buildMockFlights()),
  );
}
