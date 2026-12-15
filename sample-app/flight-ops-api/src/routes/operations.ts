import { Router, type RequestHandler } from 'express';
import { parseParams, parseQuery } from '../middleware/validate.js';
import type { FlightService } from '../services/flightService.js';
import { GATES } from '../services/gates.js';
import type { PassengerService } from '../services/passengerService.js';
import type { Repositories } from '../store/repositories.js';
import { notificationsQuery, passengerSearchQuery, pnrParam } from './schemas.js';

export function operationsRoutes(deps: {
  flights: FlightService;
  passengers: PassengerService;
  repos: Repositories;
  requireApiKey: RequestHandler;
}): Router {
  const router = Router();

  router.get('/gates', (_req, res) => {
    const flights = deps.flights.list();
    const data = GATES.map((gate) => ({
      gate,
      terminal: 'T3',
      flights: flights.filter((f) => f.gate === gate),
    }));
    res.json({ data });
  });

  router.get('/stats/on-time', (_req, res) => {
    res.json({ data: deps.flights.onTimeStats() });
  });

  router.get('/bookings/:pnr', (req, res) => {
    const { pnr } = parseParams(pnrParam, req);
    res.json({ data: deps.passengers.booking(pnr) });
  });

  router.get('/passengers', deps.requireApiKey, (req, res) => {
    const { name } = parseQuery(passengerSearchQuery, req);
    const data = deps.passengers.search(name);
    res.json({ data, meta: { count: data.length } });
  });

  router.get('/notifications', deps.requireApiKey, (req, res) => {
    const data = deps.repos.notifications.list(parseQuery(notificationsQuery, req));
    res.json({ data, meta: { count: data.length } });
  });

  router.get('/ops-alerts', deps.requireApiKey, (_req, res) => {
    res.json({ data: deps.repos.opsAlerts.list() });
  });

  return router;
}
