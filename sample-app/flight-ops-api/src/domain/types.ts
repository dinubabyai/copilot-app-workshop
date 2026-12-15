export const FLIGHT_STATUSES = [
  'SCHEDULED',
  'BOARDING',
  'DELAYED',
  'DEPARTED',
  'CANCELLED',
  'ARRIVED',
] as const;
export type FlightStatus = (typeof FLIGHT_STATUSES)[number];

export interface Airport {
  code: string;
  city: string;
  airport: string;
}

export interface Flight {
  id: string;
  flightNumber: string;
  airline: 'Air India';
  origin: Airport;
  destination: Airport;
  /** All timestamps are ISO-8601 UTC. */
  scheduledDeparture: string;
  estimatedDeparture: string;
  scheduledArrival: string;
  estimatedArrival: string;
  terminal: string;
  gate: string;
  status: FlightStatus;
  delayMinutes: number;
  aircraft: { type: string; registration: string };
  updatedAt: string;
}

export type NotificationChannel = 'sms' | 'email' | 'push';

export interface Passenger {
  id: string;
  /** Full name as printed on the ticket, e.g. "Priya Nair". PII: never log. */
  name: string;
  /** Booking reference. PII: never log. */
  pnr: string;
  flightNumber: string;
  seat: string;
  cabin: 'ECONOMY' | 'PREMIUM_ECONOMY' | 'BUSINESS' | 'FIRST';
  loyaltyTier: 'NONE' | 'SILVER' | 'GOLD' | 'PLATINUM';
  contact: { email: string; phone: string };
  notificationPreferences: { channels: NotificationChannel[]; language: 'en' | 'hi' };
}

export type FlightEventType =
  | 'STATUS_CHANGED'
  | 'GATE_CHANGED'
  | 'DELAY_UPDATED'
  | 'BOARDING_STARTED';

export interface FlightEvent {
  id: string;
  flightNumber: string;
  type: FlightEventType;
  message: string;
  occurredAt: string;
}

export type NotificationStatus = 'QUEUED' | 'SENT' | 'FAILED';

export interface PassengerNotification {
  id: string;
  passengerId: string;
  flightNumber: string;
  channel: NotificationChannel;
  kind: 'GATE_CHANGE' | 'DELAY' | 'CANCELLATION' | 'BOARDING';
  message: string;
  status: NotificationStatus;
  attempts: number;
  createdAt: string;
  sentAt?: string;
}

export type OpsAlertSeverity = 'INFO' | 'WARNING' | 'CRITICAL';

export interface OpsAlert {
  id: string;
  flightNumber: string;
  severity: OpsAlertSeverity;
  target: 'ops-channel' | 'duty-manager';
  message: string;
  createdAt: string;
}
