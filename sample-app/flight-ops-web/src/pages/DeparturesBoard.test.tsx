import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { DeparturesBoard } from './DeparturesBoard';

function renderBoard() {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
  return render(
    <MemoryRouter>
      <DeparturesBoard />
    </MemoryRouter>,
  );
}

describe('DeparturesBoard', () => {
  it('renders all departures and stats', async () => {
    renderBoard();
    const list = await screen.findByRole('list', { name: 'Departures' });
    expect(within(list).getAllByTestId('flight-card')).toHaveLength(20);
    expect(screen.getByTestId('stat-on-time')).toHaveTextContent('70%');
    expect(screen.getByTestId('stat-avg-delay')).toHaveTextContent('38 min');
  });

  it('filters by status and search text', async () => {
    const user = userEvent.setup();
    const { container } = renderBoard();
    await screen.findByRole('list', { name: 'Departures' });

    await user.selectOptions(container.querySelector<HTMLSelectElement>('select[name="status"]')!, 'DELAYED');
    expect(screen.getAllByTestId('flight-card')).toHaveLength(4);

    await user.type(container.querySelector<HTMLInputElement>('input[name="q"]')!, 'dubai');
    expect(screen.getAllByTestId('flight-card')).toHaveLength(1);
    expect(screen.getByText('AI-915')).toBeInTheDocument();
  });

  it('shows an empty state that can clear filters', async () => {
    const user = userEvent.setup();
    const { container } = renderBoard();
    await screen.findByRole('list', { name: 'Departures' });

    await user.type(container.querySelector<HTMLInputElement>('input[name="q"]')!, 'nowhere');
    expect(screen.getByText('No flights match your filters')).toBeInTheDocument();

    await user.click(screen.getAllByRole('button', { name: 'Clear filters' })[0]);
    expect(screen.getAllByTestId('flight-card')).toHaveLength(20);
  });
});
