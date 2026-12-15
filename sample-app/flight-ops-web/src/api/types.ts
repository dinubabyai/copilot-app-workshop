export type FlightStatus = 'SCHEDULED' | 'BOARDING' | 'DELAYED' | 'DEPARTED' | 'CANCELLED' | 'ARRIVED';

export const FLIGHT_STATUSES: readonly FlightStatus[] = [
  'SCHEDULED',
  'BOARDING',
  'DELAYED',
  'DEPARTED',
  'CANCELLED',
  'ARRIVED',
];

export interface Airport {
  code: string;
  city: string;
  airport: string;
}

export interface Aircraft {
  type: string;
  registration: string;
}

export interface Flight {
  id: string;
  flightNumber: string;
  airline: 'Air India';
  origin: Airport;
  destination: Airport;
  scheduledDeparture: string;
  estimatedDeparture: string;
  scheduledArrival: string;
  estimatedArrival: string;
  terminal: string;
  gate: string;
  status: FlightStatus;
  delayMinutes: number;
  aircraft: Aircraft;
  updatedAt: string;
}

export type FlightEventType = 'STATUS_CHANGED' | 'GATE_CHANGED' | 'DELAY_UPDATED' | 'BOARDING_STARTED';

export interface FlightEvent {
  id: string;
  flightNumber: string;
  type: FlightEventType;
  message: string;
  occurredAt: string;
}

export interface OnTimeStats {
  total: number;
  onTime: number;
  delayed: number;
  cancelled: number;
  onTimePercentage: number;
  averageDelayMinutes: number;
}

export interface FlightQuery {
  status?: FlightStatus | '';
  gate?: string;
  destination?: string;
  q?: string;
}

export interface FlightListResponse {
  data: Flight[];
  meta: { count: number; generatedAt: string };
}

export interface ApiErrorBody {
  error: { code: string; message: string };
}

export type DataSource = 'api' | 'mock';

export interface Sourced<T> {
  data: T;
  source: DataSource;
}
