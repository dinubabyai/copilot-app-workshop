import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useFlights } from './useFlights';

describe('useFlights', () => {
  it('loads departures from the mock fallback when the API is down', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));

    const { result } = renderHook(() => useFlights(0));
    expect(result.current.loading).toBe(true);

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.source).toBe('mock');
    expect(result.current.flights).toHaveLength(20);
    expect(result.current.flights[0].flightNumber).toBe('AI-101');
    expect(result.current.stats?.cancelled).toBe(1);
    expect(result.current.error).toBeNull();
  });

  it('polls on the configured interval', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const fetchMock = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));
    vi.stubGlobal('fetch', fetchMock);

    const { result } = renderHook(() => useFlights(30_000));
    await waitFor(() => expect(result.current.loading).toBe(false));
    const initialCalls = fetchMock.mock.calls.length;

    await act(async () => {
      await vi.advanceTimersByTimeAsync(30_000);
    });

    expect(fetchMock.mock.calls.length).toBe(initialCalls * 2);
  });

  it('exposes an error when the API rejects the request', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ error: { code: 'BAD_REQUEST', message: 'Invalid status' } }), { status: 400 }),
      ),
    );

    const { result } = renderHook(() => useFlights(0));

    await waitFor(() => expect(result.current.error).toBe('Invalid status'));
    expect(result.current.flights).toEqual([]);
  });
});
