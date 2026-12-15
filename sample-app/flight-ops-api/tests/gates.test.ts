import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { buildTestApp } from './helpers.js';

describe('GET /api/gates/:gate/schedule', () => {
  const { app } = buildTestApp();

  it('lists remaining departures at a gate in estimated-departure order', async () => {
    const res = await request(app).get('/api/gates/12/schedule').expect(200);
    expect(res.body.data.map((f: { flightNumber: string }) => f.flightNumber)).toEqual([
      'AI-503',
      'AI-805',
      'AI-381',
      'AI-315',
    ]);
  });

  it('returns 404 for gates that do not exist and 400 for malformed ones', async () => {
    await request(app).get('/api/gates/13/schedule').expect(404);
    await request(app).get('/api/gates/A1/schedule').expect(400);
  });
});
