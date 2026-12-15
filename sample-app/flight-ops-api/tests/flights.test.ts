import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { buildTestApp } from './helpers.js';

describe('GET /api/flights', () => {
  const { app } = buildTestApp();

  it('returns the 20 seeded departures ordered by scheduled time', async () => {
    const res = await request(app).get('/api/flights').expect(200);
    expect(res.body.meta.count).toBe(20);
    const times: string[] = res.body.data.map((f: { scheduledDeparture: string }) => f.scheduledDeparture);
    expect([...times].sort()).toEqual(times);
  });

  it('filters by status, gate and destination', async () => {
    const delayed = await request(app).get('/api/flights?status=DELAYED').expect(200);
    expect(delayed.body.data.every((f: { status: string }) => f.status === 'DELAYED')).toBe(true);
    expect(delayed.body.meta.count).toBe(4);

    const gate12 = await request(app).get('/api/flights?gate=12').expect(200);
    expect(gate12.body.meta.count).toBe(5);

    const blr = await request(app).get('/api/flights?destination=blr').expect(200);
    expect(blr.body.data[0].flightNumber).toBe('AI-503');
  });

  it('supports free-text search by city or flight number', async () => {
    const res = await request(app).get('/api/flights?q=london').expect(200);
    expect(res.body.data.map((f: { flightNumber: string }) => f.flightNumber)).toEqual(['AI-111']);
  });

  it('rejects an unknown status with a validation error', async () => {
    const res = await request(app).get('/api/flights?status=LATE').expect(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});

describe('GET /api/flights/:flightNumber', () => {
  const { app } = buildTestApp();

  it('returns a single flight with UTC timestamps', async () => {
    const res = await request(app).get('/api/flights/AI-503').expect(200);
    expect(res.body.data).toMatchObject({
      flightNumber: 'AI-503',
      status: 'DELAYED',
      delayMinutes: 40,
      gate: '12',
      scheduledDeparture: '2026-12-16T04:30:00.000Z',
      estimatedDeparture: '2026-12-16T05:10:00.000Z',
    });
  });

  it('accepts flight numbers without a dash', async () => {
    await request(app).get('/api/flights/ai503').expect(200);
  });

  it('returns 404 for an unknown flight and 400 for a malformed one', async () => {
    await request(app).get('/api/flights/AI-9999').expect(404);
    await request(app).get('/api/flights/BA-123').expect(400);
  });

  it('returns the event timeline', async () => {
    const res = await request(app).get('/api/flights/AI-503/events').expect(200);
    expect(res.body.data.map((e: { type: string }) => e.type)).toEqual(['STATUS_CHANGED', 'DELAY_UPDATED']);
  });
});

describe('misc endpoints', () => {
  const { app } = buildTestApp();

  it('reports health and schema version', async () => {
    const res = await request(app).get('/api/health').expect(200);
    expect(res.body).toEqual({ status: 'ok', schemaVersion: 3 });
  });

  it('lists gates with their flights', async () => {
    const res = await request(app).get('/api/gates').expect(200);
    const gate17 = res.body.data.find((g: { gate: string }) => g.gate === '17');
    expect(gate17.flights).toHaveLength(5);
  });

  it('returns 404 JSON for unknown routes', async () => {
    const res = await request(app).get('/api/nope').expect(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });
});
