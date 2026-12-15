import type { Airport } from './types';

export const AIRPORTS: Record<string, Airport> = {
  DEL: { code: 'DEL', city: 'New Delhi', airport: 'Indira Gandhi International Airport' },
  JFK: { code: 'JFK', city: 'New York', airport: 'John F. Kennedy International Airport' },
  LHR: { code: 'LHR', city: 'London', airport: 'Heathrow Airport' },
  BOM: { code: 'BOM', city: 'Mumbai', airport: 'Chhatrapati Shivaji Maharaj International Airport' },
  BLR: { code: 'BLR', city: 'Bengaluru', airport: 'Kempegowda International Airport' },
  HYD: { code: 'HYD', city: 'Hyderabad', airport: 'Rajiv Gandhi International Airport' },
  CDG: { code: 'CDG', city: 'Paris', airport: 'Charles de Gaulle Airport' },
  MAA: { code: 'MAA', city: 'Chennai', airport: 'Chennai International Airport' },
  SFO: { code: 'SFO', city: 'San Francisco', airport: 'San Francisco International Airport' },
  CCU: { code: 'CCU', city: 'Kolkata', airport: 'Netaji Subhas Chandra Bose International Airport' },
  DXB: { code: 'DXB', city: 'Dubai', airport: 'Dubai International Airport' },
  SYD: { code: 'SYD', city: 'Sydney', airport: 'Sydney Kingsford Smith Airport' },
  PNQ: { code: 'PNQ', city: 'Pune', airport: 'Pune International Airport' },
  SIN: { code: 'SIN', city: 'Singapore', airport: 'Singapore Changi Airport' },
  GOI: { code: 'GOI', city: 'Goa', airport: 'Dabolim Airport' },
  ORD: { code: 'ORD', city: 'Chicago', airport: "O'Hare International Airport" },
  COK: { code: 'COK', city: 'Kochi', airport: 'Cochin International Airport' },
  HKG: { code: 'HKG', city: 'Hong Kong', airport: 'Hong Kong International Airport' },
  JAI: { code: 'JAI', city: 'Jaipur', airport: 'Jaipur International Airport' },
  YYZ: { code: 'YYZ', city: 'Toronto', airport: 'Toronto Pearson International Airport' },
  AMD: { code: 'AMD', city: 'Ahmedabad', airport: 'Sardar Vallabhbhai Patel International Airport' },
};

export function lookupAirport(code: string): Airport {
  return AIRPORTS[code] ?? { code, city: code, airport: `${code} Airport` };
}
