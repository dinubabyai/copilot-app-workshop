import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { buildTestApp } from './helpers.js';

describe('x-request-id', () => {
  const { app } = buildTestApp();

  it('generates a request id when none is supplied', async () => {
    const res = await request(app).get('/api/health').expect(200);
    expect(res.headers['x-request-id']).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('echoes a well-formed caller id and replaces a malformed one', async () => {
    const ok = await request(app).get('/api/health').set('x-request-id', 'web-1234abcd');
    expect(ok.headers['x-request-id']).toBe('web-1234abcd');
    const bad = await request(app).get('/api/health').set('x-request-id', '<script>');
    expect(bad.headers['x-request-id']).not.toBe('<script>');
  });
});
