import type { RequestHandler } from 'express';
import type { Logger } from '../utils/logger.js';

/** Logs method, path and status only. Query strings are not logged because they can contain PNRs. */
export function requestLogger(logger: Logger): RequestHandler {
  return (req, res, next) => {
    const start = process.hrtime.bigint();
    res.on('finish', () => {
      logger.info('http.request', {
        requestId: res.locals.requestId as string | undefined,
        method: req.method,
        path: req.path,
        status: res.statusCode,
        durationMs: Number((process.hrtime.bigint() - start) / 1_000_000n),
      });
    });
    next();
  };
}
