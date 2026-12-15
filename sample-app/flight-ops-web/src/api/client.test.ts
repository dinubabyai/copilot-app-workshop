import { describe, expect, it, vi } from 'vitest';
import { NotFoundError, getFlight, getFlights, getOnTimeStats } from './client';
import type { Flight } from './types';
import { buildMockFlights } from './mockData';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

describe('api client', () => {
  it('returns live API data and passes query params', async () => {
    const live: Flight[] = buildMockFlights().slice(0, 2);
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({ data: live, meta: { count: 2, generatedAt: new Date().toISOString() } }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const result = await getFlights({ status: 'DELAYED', gate: '' });

    expect(result.source).toBe('api');
    expect(result.data).toHaveLength(2);
    expect(fetchMock.mock.calls[0][0]).toBe('/api/flights?status=DELAYED');
  });

  it('falls back to mock data when the network request fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));

    const result = await getFlights();

    expect(result.source).toBe('mock');
    expect(result.data).toHaveLength(20);
  });

  it('falls back to mock data when the dev proxy returns a 5xx', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('', { status: 500 })));

    const result = await getOnTimeStats();

    expect(result.source).toBe('mock');
    expect(result.data.total).toBe(20);
  });

  it('surfaces 404s from the API as NotFoundError', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(jsonResponse({ error: { code: 'NOT_FOUND', message: 'No such flight' } }, 404)),
    );

    await expect(getFlight('AI-999')).rejects.toBeInstanceOf(NotFoundError);
  });

  it('raises NotFoundError for unknown flights in offline mode', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));

    await expect(getFlight('AI-999')).rejects.toThrow('AI-999');
    await expect(getFlight('AI-503')).resolves.toMatchObject({ source: 'mock', data: { gate: '12' } });
  });
});
