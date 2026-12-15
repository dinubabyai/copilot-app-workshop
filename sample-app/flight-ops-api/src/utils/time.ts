const MINUTE_MS = 60_000;

export function addMinutes(iso: string, minutes: number): string {
  return new Date(new Date(iso).getTime() + minutes * MINUTE_MS).toISOString();
}

export function minutesBetween(fromIso: string, toIso: string): number {
  return Math.round((new Date(toIso).getTime() - new Date(fromIso).getTime()) / MINUTE_MS);
}

/** Builds an ISO UTC timestamp for HH:MM on the given UTC date (YYYY-MM-DD). */
export function utcAt(date: string, hhmm: string): string {
  return new Date(`${date}T${hhmm}:00.000Z`).toISOString();
}

export function todayUtc(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

const IST_FORMAT = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Kolkata',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

/** Formats a UTC timestamp as local Indian time for passenger-facing text, e.g. "10:00 IST". */
export function formatIst(iso: string): string {
  return `${IST_FORMAT.format(new Date(iso))} IST`;
}
