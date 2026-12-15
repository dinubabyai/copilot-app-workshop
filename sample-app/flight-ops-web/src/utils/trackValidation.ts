import { FLIGHT_NUMBER_PATTERN, normaliseFlightNumber } from './flightFilters';

export interface FormErrors {
  flightNumber?: string;
  travelDate?: string;
}

export function validateTrackForm(flightNumber: string, travelDate: string): FormErrors {
  const errors: FormErrors = {};
  if (!flightNumber.trim()) {
    errors.flightNumber = 'Enter a flight number, for example AI-503.';
  } else if (!FLIGHT_NUMBER_PATTERN.test(normaliseFlightNumber(flightNumber))) {
    errors.flightNumber = 'Flight numbers start with AI- followed by 2 to 4 digits, for example AI-503.';
  }
  if (!travelDate) {
    errors.travelDate = 'Choose your travel date.';
  } else if (!/^\d{4}-\d{2}-\d{2}$/.test(travelDate)) {
    errors.travelDate = 'Enter the date as YYYY-MM-DD.';
  }
  return errors;
}
