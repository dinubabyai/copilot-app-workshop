import type { Flight, Passenger } from '../domain/types.js';
import type { Repositories } from '../store/repositories.js';
import { notFound } from '../utils/errors.js';

export interface BookingSummary {
  pnr: string;
  passengerName: string;
  seat: string;
  cabin: Passenger['cabin'];
  flight: Flight;
}

/** "Priya Nair" -> "NAIR/PRIYA" (IATA boarding pass format: SURNAME/GIVEN). */
export function boardingPassName(name: string): string {
  const parts = name.trim().split(/\s+/);
  const surname = parts.pop() ?? '';
  return `${surname}/${parts.join(' ')}`.toUpperCase();
}

/** "Priya Nair" -> "P. Nair" for passenger-facing screens. */
export function maskedName(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length < 2) return name;
  return `${parts[0]?.charAt(0)}. ${parts.slice(1).join(' ')}`;
}

function csvCell(value: string): string {
  return /[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

export class PassengerService {
  constructor(private readonly repos: Repositories) {}

  manifest(flightNumber: string): Passenger[] {
    const flight = this.repos.flights.findByNumber(flightNumber);
    if (!flight) throw notFound(`Flight ${flightNumber}`);
    return this.repos.passengers.byFlight(flight.flightNumber);
  }

  manifestCsv(flightNumber: string): string {
    const header = ['seat', 'boarding_pass_name', 'pnr', 'cabin', 'loyalty_tier'];
    const rows = this.manifest(flightNumber).map((p) =>
      [p.seat, boardingPassName(p.name), p.pnr, p.cabin, p.loyaltyTier].map(csvCell).join(','),
    );
    return [header.join(','), ...rows].join('\n') + '\n';
  }

  search(name: string): Passenger[] {
    return this.repos.passengers.searchByName(name);
  }

  booking(pnr: string): BookingSummary {
    const passenger = this.repos.passengers.findByPnr(pnr);
    const flight = passenger && this.repos.flights.findByNumber(passenger.flightNumber);
    if (!passenger || !flight) throw notFound(`Booking ${pnr}`);
    return {
      pnr: passenger.pnr,
      passengerName: maskedName(passenger.name),
      seat: passenger.seat,
      cabin: passenger.cabin,
      flight,
    };
  }
}
