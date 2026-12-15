import type { FlightStatus } from '../api/types';

export const STATUS_LABELS: Record<FlightStatus, string> = {
  SCHEDULED: 'Scheduled',
  BOARDING: 'Boarding',
  DELAYED: 'Delayed',
  DEPARTED: 'Departed',
  CANCELLED: 'Cancelled',
  ARRIVED: 'Arrived',
};
