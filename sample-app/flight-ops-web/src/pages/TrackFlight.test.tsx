import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { TrackFlight } from './TrackFlight';

function renderTrack() {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
  return render(
    <MemoryRouter>
      <TrackFlight />
    </MemoryRouter>,
  );
}

describe('TrackFlight', () => {
  it('validates the flight number format', async () => {
    const user = userEvent.setup();
    renderTrack();

    await user.type(screen.getByLabelText('Flight number'), 'BA-123');
    await user.click(screen.getByRole('button', { name: 'Track flight' }));

    expect(screen.getByRole('alert')).toHaveTextContent('AI- followed by 2 to 4 digits');
    expect(screen.getByLabelText('Flight number')).toHaveAttribute('aria-invalid', 'true');
  });

  it("finds today's flight", async () => {
    const user = userEvent.setup();
    renderTrack();

    await user.type(screen.getByLabelText('Flight number'), 'ai503');
    await user.click(screen.getByRole('button', { name: 'Track flight' }));

    expect(await screen.findByTestId('flight-card')).toHaveTextContent('Bengaluru');
  });

  it('explains when a flight is unknown', async () => {
    const user = userEvent.setup();
    renderTrack();

    await user.type(screen.getByLabelText('Flight number'), 'AI-999');
    await user.click(screen.getByRole('button', { name: 'Track flight' }));

    expect(await screen.findByText(/couldn't find AI-999/)).toBeInTheDocument();
  });
});
