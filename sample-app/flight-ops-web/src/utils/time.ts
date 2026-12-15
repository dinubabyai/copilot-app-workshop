const IST_TIME_ZONE = 'Asia/Kolkata';

const timeFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: IST_TIME_ZONE,
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

const dateFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: IST_TIME_ZONE,
  weekday: 'short',
  day: 'numeric',
  month: 'short',
});

const isoDateFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: IST_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

function toDate(iso: string): Date | null {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Formats an ISO UTC timestamp as a 24h IST clock time, e.g. "10:00 IST". */
export function formatTimeIST(iso: string): string {
  const date = toDate(iso);
  return date ? `${timeFormatter.format(date)} IST` : '--:--';
}

/** Formats an ISO UTC timestamp as a short IST date, e.g. "Tue, 15 Dec". */
export function formatDateIST(iso: string): string {
  const date = toDate(iso);
  return date ? dateFormatter.format(date) : '';
}

/** Returns the IST calendar date (YYYY-MM-DD) for an instant. */
export function toISTDateKey(input: string | Date): string {
  const date = typeof input === 'string' ? toDate(input) : input;
  return date ? isoDateFormatter.format(date) : '';
}

/** Formats a duration in minutes, e.g. 170 → "2h 50m". */
export function formatDuration(totalMinutes: number): string {
  if (!Number.isFinite(totalMinutes) || totalMinutes <= 0) return '0m';
  const minutes = Math.round(totalMinutes);
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

/** Formats a delay for badges, e.g. 40 → "+40 min", 75 → "+1h 15m". */
export function formatDelay(delayMinutes: number): string {
  if (!Number.isFinite(delayMinutes) || delayMinutes <= 0) return 'On time';
  return delayMinutes < 60 ? `+${Math.round(delayMinutes)} min` : `+${formatDuration(delayMinutes)}`;
}

/** Minutes between two ISO timestamps (end - start). */
export function minutesBetween(startIso: string, endIso: string): number {
  const start = toDate(startIso);
  const end = toDate(endIso);
  if (!start || !end) return 0;
  return Math.round((end.getTime() - start.getTime()) / 60_000);
}

export function addMinutes(iso: string, minutes: number): string {
  const date = toDate(iso);
  if (!date) return iso;
  return new Date(date.getTime() + minutes * 60_000).toISOString();
}
