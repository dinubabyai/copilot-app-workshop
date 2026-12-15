import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { boardingPassName, maskedName } from '../src/services/passengerService.js';
import { auth, buildTestApp } from './helpers.js';

describe('name formatting', () => {
  it('formats boarding pass names as SURNAME/GIVEN', () => {
    expect(boardingPassName('Priya Nair')).toBe('NAIR/PRIYA');
    expect(boardingPassName('Mary Ann Thomas')).toBe('THOMAS/MARY ANN');
    expect(boardingPassName('Madonna')).toBe('MADONNA/');
  });

  it('masks names for passenger-facing screens', () => {
    expect(maskedName('Priya Nair')).toBe('P. Nair');
  });
});

describe('passenger endpoints', () => {
  const { app, repos } = buildTestApp();
  const passenger = repos.passengers.byFlight('AI-503')[0]!;

  it('looks up a booking by PNR without exposing the full name', async () => {
    const res = await request(app).get(`/api/bookings/${passenger.pnr}`).expect(200);
    expect(res.body.data.flight.flightNumber).toBe('AI-503');
    expect(res.body.data.passengerName).toBe(maskedName(passenger.name));
    expect(JSON.stringify(res.body)).not.toContain(passenger.contact.email);
  });

  it('validates PNR format', async () => {
    await request(app).get('/api/bookings/abc').expect(400);
    await request(app).get('/api/bookings/ZZZZZZ').expect(404);
  });

  it('protects the manifest and passenger search behind the API key', async () => {
    await request(app).get('/api/flights/AI-503/passengers').expect(401);
    await request(app).get('/api/passengers?name=nair').expect(401);
    const res = await request(app).get('/api/flights/AI-503/passengers').set(auth).expect(200);
    expect(res.body.meta.count).toBe(3);
  });

  it('exports the manifest as CSV', async () => {
    const res = await request(app).get('/api/flights/AI-503/manifest.csv').set(auth).expect(200);
    expect(res.headers['content-type']).toContain('text/csv');
    const lines = res.text.trim().split('\n');
    expect(lines[0]).toBe('seat,boarding_pass_name,pnr,cabin,loyalty_tier');
    expect(lines[1]?.split(',')[0]).toMatch(/^\d{1,2}[A-F]$/);
    expect(lines).toHaveLength(4);
  });

  it('matches names regardless of accents', async () => {
    const accented = { ...passenger, id: 'pax_test_1', name: 'Jürgen Müller' };
    repos.passengers.save(accented);
    const res = await request(app).get('/api/passengers?name=muller').set(auth).expect(200);
    expect(res.body.data.map((p: { id: string }) => p.id)).toContain('pax_test_1');
  });

  it('searches passengers by name', async () => {
    const term = passenger.name.split(' ')[1]!;
    const res = await request(app).get(`/api/passengers?name=${encodeURIComponent(term)}`).set(auth).expect(200);
    expect(res.body.data.some((p: { id: string }) => p.id === passenger.id)).toBe(true);
  });
});
