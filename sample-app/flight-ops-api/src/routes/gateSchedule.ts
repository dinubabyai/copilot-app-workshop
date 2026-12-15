import { Router } from 'express';
import { z } from 'zod';
import { parseParams } from '../middleware/validate.js';
import type { FlightService } from '../services/flightService.js';
import { isKnownGate } from '../services/gates.js';
import { notFound } from '../utils/errors.js';

const gateParam = z.object({ gate: z.string().regex(/^\d{1,2}$/, 'Gate must be a number like 14') });

export function gateScheduleRoutes(deps: { flights: FlightService }): Router {
  const router = Router();

  router.get('/:gate/schedule', (req, res) => {
    const { gate } = parseParams(gateParam, req);
    if (!isKnownGate(gate)) throw notFound(`Gate ${gate}`);
    const data = deps.flights
      .list({ gate })
      .filter((f) => !['DEPARTED', 'CANCELLED', 'ARRIVED'].includes(f.status))
      .sort((a, b) => a.estimatedDeparture.localeCompare(b.estimatedDeparture))
      .map((f) => ({
        flightNumber: f.flightNumber,
        destination: f.destination.code,
        estimatedDeparture: f.estimatedDeparture,
        status: f.status,
      }));
    res.json({ data, meta: { gate, count: data.length } });
  });

  return router;
}
