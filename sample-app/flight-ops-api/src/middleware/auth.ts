import { timingSafeEqual } from 'node:crypto';
import type { RequestHandler } from 'express';
import { HttpError } from '../utils/errors.js';

/** Operations endpoints require the `x-api-key` header. */
export function requireApiKey(apiKey: string): RequestHandler {
  const expected = Buffer.from(apiKey);
  return (req, _res, next) => {
    const provided = Buffer.from(req.header('x-api-key') ?? '');
    if (provided.length !== expected.length || !timingSafeEqual(provided, expected)) {
      next(new HttpError(401, 'UNAUTHORIZED', 'Missing or invalid API key'));
      return;
    }
    next();
  };
}
