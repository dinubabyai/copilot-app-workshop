import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { findMockFlight } from '../api/mockData';
import type { Flight } from '../api/types';
import { FlightCard } from './FlightCard';

const NOW = new Date('2026-12-15T00:00:00Z');

function renderCard(flight: Flight) {
  return render(
    <MemoryRouter>
      <ul>
        <FlightCard flight={flight} />
      </ul>
    </MemoryRouter>,
  );
}

describe('FlightCard', () => {
  it('shows destination, IST times and gate for a delayed flight', () => {
    renderCard(findMockFlight('AI-503', NOW)!);
    const card = screen.getByTestId('flight-card');

    expect(within(card).getByText('AI-503')).toBeInTheDocument();
    expect(within(card).getByText('Bengaluru')).toBeInTheDocument();
    expect(within(card).getByText('BLR')).toBeInTheDocument();
    expect(within(card).getByText('10:00 IST')).toBeInTheDocument();
    expect(within(card).getByText('10:40 IST')).toBeInTheDocument();
    expect(within(card).getByTestId('gate-number')).toHaveTextContent('12');
    expect(within(card).getByText('Terminal T3')).toBeInTheDocument();
    expect(within(card).getByTestId('delay-badge')).toHaveTextContent('+40 min');
    expect(within(card).getByText('Delayed')).toBeInTheDocument();
  });

  it('links to the flight detail page', () => {
    renderCard(findMockFlight('AI-503', NOW)!);
    expect(screen.getByRole('link')).toHaveAttribute('href', '/flights/AI-503');
  });

  it('omits the delay badge for on-time flights', () => {
    renderCard(findMockFlight('AI-439', NOW)!);
    expect(screen.queryByTestId('delay-badge')).not.toBeInTheDocument();
    expect(screen.getByText('Boarding')).toBeInTheDocument();
  });

  it('hides the estimated time for cancelled flights', () => {
    renderCard(findMockFlight('AI-475', NOW)!);
    expect(screen.getByText('—')).toBeInTheDocument();
    expect(screen.getByText('Cancelled')).toBeInTheDocument();
  });
});
