import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { auth, buildTestApp } from './helpers.js';

describe('PATCH /api/flights/:flightNumber/status', () => {
  it('requires an API key', async () => {
    const { app } = buildTestApp();
    await request(app).patch('/api/flights/AI-805/status').send({ status: 'BOARDING' }).expect(401);
  });

  it('moves a flight to boarding and records a timeline event', async () => {
    const { app, repos } = buildTestApp();
    const res = await request(app)
      .patch('/api/flights/AI-805/status')
      .set(auth)
      .send({ status: 'BOARDING' })
      .expect(200);
    expect(res.body.data.status).toBe('BOARDING');
    expect(repos.events.forFlight('AI-805').at(-1)?.type).toBe('BOARDING_STARTED');
  });

  it('rejects illegal transitions', async () => {
    const { app } = buildTestApp();
    const res = await request(app)
      .patch('/api/flights/AI-101/status')
      .set(auth)
      .send({ status: 'BOARDING' })
      .expect(409);
    expect(res.body.error.message).toMatch(/DEPARTED to BOARDING/);
  });

  it('requires delayMinutes when delaying a flight', async () => {
    const { app } = buildTestApp();
    await request(app).patch('/api/flights/AI-805/status').set(auth).send({ status: 'DELAYED' }).expect(400);
  });

  it('recalculates estimated times when a flight is delayed', async () => {
    const { app } = buildTestApp();
    const res = await request(app)
      .patch('/api/flights/AI-805/status')
      .set(auth)
      .send({ status: 'DELAYED', delayMinutes: 50 })
      .expect(200);
    expect(res.body.data.estimatedDeparture).toBe('2026-12-16T07:30:00.000Z');
  });
});

describe('delay ops alerts', () => {
  it('raises an INFO alert to the ops channel for short delays', async () => {
    const { app, repos } = buildTestApp();
    await request(app).patch('/api/flights/AI-805/status').set(auth).send({ status: 'DELAYED', delayMinutes: 20 });
    expect(repos.opsAlerts.forFlight('AI-805')).toMatchObject([{ severity: 'INFO', target: 'ops-channel' }]);
  });

  it('escalates long-haul B777 delays over an hour to the duty manager', async () => {
    const { app, repos } = buildTestApp();
    await request(app).patch('/api/flights/AI-173/status').set(auth).send({ status: 'DELAYED', delayMinutes: 70 });
    expect(repos.opsAlerts.forFlight('AI-173')).toMatchObject([{ severity: 'WARNING', target: 'duty-manager' }]);
  });

  it('raises a CRITICAL alert for delays of two hours or more', async () => {
    const { app, repos } = buildTestApp();
    await request(app).patch('/api/flights/AI-381/status').set(auth).send({ status: 'DELAYED', delayMinutes: 150 });
    expect(repos.opsAlerts.forFlight('AI-381')[0]?.severity).toBe('CRITICAL');
  });

  it('suppresses duplicate alerts of the same severity within 10 minutes', async () => {
    const { app, repos } = buildTestApp();
    await request(app).patch('/api/flights/AI-805/status').set(auth).send({ status: 'DELAYED', delayMinutes: 20 });
    await request(app).patch('/api/flights/AI-805/status').set(auth).send({ status: 'DELAYED', delayMinutes: 25 });
    expect(repos.opsAlerts.forFlight('AI-805')).toHaveLength(1);
  });

  it('does not notify passengers about delays (yet)', async () => {
    const { app, repos } = buildTestApp();
    await request(app).patch('/api/flights/AI-805/status').set(auth).send({ status: 'DELAYED', delayMinutes: 45 });
    expect(repos.notifications.list({ flightNumber: 'AI-805' })).toHaveLength(0);
  });
});

describe('cancellations', () => {
  it('queues a cancellation notice for every passenger on every preferred channel', async () => {
    const { app, repos, queue } = buildTestApp();
    await request(app).patch('/api/flights/AI-805/status').set(auth).send({ status: 'CANCELLED' }).expect(200);
    await queue.drain();
    const expected = repos.passengers
      .byFlight('AI-805')
      .reduce((n, p) => n + p.notificationPreferences.channels.length, 0);
    const notifications = repos.notifications.list({ flightNumber: 'AI-805' });
    expect(notifications).toHaveLength(expected);
    expect(notifications.every((n) => n.kind === 'CANCELLATION' && n.status === 'SENT')).toBe(true);
  });
});
