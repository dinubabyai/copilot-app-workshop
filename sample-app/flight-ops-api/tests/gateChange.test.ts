import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { auth, buildTestApp, sleep } from './helpers.js';

describe('gate change service', () => {
  it('moves a flight to a free gate and records the change', async () => {
    const { app, repos } = buildTestApp();
    const res = await request(app).patch('/api/flights/AI-503/gate').set(auth).send({ gate: '16' }).expect(200);
    expect(res.body.data.gate).toBe('16');
    expect(res.body.meta.previousGate).toBe('12');
    expect(repos.events.forFlight('AI-503').at(-1)).toMatchObject({
      type: 'GATE_CHANGED',
      message: 'Gate changed from 12 to 16',
    });
  });

  it('refuses a gate that is occupied within the turnaround window', async () => {
    const { app } = buildTestApp();
    const res = await request(app).patch('/api/flights/AI-503/gate').set(auth).send({ gate: '14' }).expect(409);
    expect(res.body.error.message).toContain('AI-143');
  });

  it('allows an occupied gate when forced', async () => {
    const { app } = buildTestApp();
    await request(app).patch('/api/flights/AI-503/gate').set(auth).send({ gate: '14', force: true }).expect(200);
  });

  it('rejects unknown gates and departed flights', async () => {
    const { app } = buildTestApp();
    await request(app).patch('/api/flights/AI-503/gate').set(auth).send({ gate: '13' }).expect(400);
    await request(app).patch('/api/flights/AI-101/gate').set(auth).send({ gate: '16' }).expect(409);
  });

  it('is a no-op when the gate is unchanged', async () => {
    const { gateChanges } = buildTestApp();
    expect(gateChanges.changeGate('AI-503', '12').notifications).toHaveLength(0);
  });

  it('notifies every passenger on the flight', { retry: 2 }, async () => {
    const { gateChanges, repos, senders } = buildTestApp();
    const result = gateChanges.changeGate('AI-503', '16');
    await sleep(23);
    expect(senders.sent).toHaveLength(result.notifications.length);
    expect(repos.notifications.list({ flightNumber: 'AI-503' }).every((n) => n.status === 'SENT')).toBe(true);
    expect(senders.sent[0]?.message).toContain('now departing from gate 16 (was 12) at 10:40 IST');
  });
});
