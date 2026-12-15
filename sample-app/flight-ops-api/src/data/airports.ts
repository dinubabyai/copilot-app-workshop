import type { Airport } from '../domain/types.js';

export const AIRPORTS: Record<string, Airport> = {
  DEL: { code: 'DEL', city: 'New Delhi', airport: 'Indira Gandhi International' },
  JFK: { code: 'JFK', city: 'New York', airport: 'John F. Kennedy International' },
  LHR: { code: 'LHR', city: 'London', airport: 'Heathrow' },
  BOM: { code: 'BOM', city: 'Mumbai', airport: 'Chhatrapati Shivaji Maharaj International' },
  BLR: { code: 'BLR', city: 'Bengaluru', airport: 'Kempegowda International' },
  HYD: { code: 'HYD', city: 'Hyderabad', airport: 'Rajiv Gandhi International' },
  CDG: { code: 'CDG', city: 'Paris', airport: 'Charles de Gaulle' },
  MAA: { code: 'MAA', city: 'Chennai', airport: 'Chennai International' },
  SFO: { code: 'SFO', city: 'San Francisco', airport: 'San Francisco International' },
  CCU: { code: 'CCU', city: 'Kolkata', airport: 'Netaji Subhas Chandra Bose International' },
  DXB: { code: 'DXB', city: 'Dubai', airport: 'Dubai International' },
  SYD: { code: 'SYD', city: 'Sydney', airport: 'Kingsford Smith' },
  PNQ: { code: 'PNQ', city: 'Pune', airport: 'Pune International' },
  SIN: { code: 'SIN', city: 'Singapore', airport: 'Changi' },
  GOI: { code: 'GOI', city: 'Goa', airport: 'Manohar International' },
  ORD: { code: 'ORD', city: 'Chicago', airport: "O'Hare International" },
  COK: { code: 'COK', city: 'Kochi', airport: 'Cochin International' },
  HKG: { code: 'HKG', city: 'Hong Kong', airport: 'Hong Kong International' },
  JAI: { code: 'JAI', city: 'Jaipur', airport: 'Jaipur International' },
  YYZ: { code: 'YYZ', city: 'Toronto', airport: 'Pearson International' },
  AMD: { code: 'AMD', city: 'Ahmedabad', airport: 'Sardar Vallabhbhai Patel International' },
};

export function airport(code: string): Airport {
  const found = AIRPORTS[code];
  if (!found) throw new Error(`Unknown airport code: ${code}`);
  return found;
}
