import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DelayBadge } from './DelayBadge';

describe('DelayBadge', () => {
  it('shows the delay in minutes', () => {
    render(<DelayBadge delayMinutes={40} />);
    expect(screen.getByTestId('delay-badge')).toHaveTextContent('Delay +40 min');
  });

  it('formats delays over an hour', () => {
    render(<DelayBadge delayMinutes={75} />);
    expect(screen.getByTestId('delay-badge')).toHaveTextContent('+1h 15m');
  });

  it('renders nothing when the flight is on time', () => {
    const { container } = render(<DelayBadge delayMinutes={0} />);
    expect(container).toBeEmptyDOMElement();
  });
});
