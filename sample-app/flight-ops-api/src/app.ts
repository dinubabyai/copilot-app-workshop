import express, { type Express } from 'express';
import { seedDatabase } from './data/seed.js';
import { requireApiKey } from './middleware/auth.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { requestId } from './middleware/requestId.js';
import { requestLogger } from './middleware/requestLogger.js';
import { flightRoutes } from './routes/flights.js';
import { gateScheduleRoutes } from './routes/gateSchedule.js';
import { operationsRoutes } from './routes/operations.js';
import { FlightService } from './services/flightService.js';
import { GateChangeService } from './services/gateChangeService.js';
import { createChannelSenders, type ChannelSenders } from './services/notificationChannels.js';
import { NotificationQueue, type NotificationQueueOptions } from './services/notificationQueue.js';
import { PassengerService } from './services/passengerService.js';
import { createEmptyDatabase, type Database } from './store/database.js';
import { LATEST_SCHEMA_VERSION, migrateTo } from './store/migrations/index.js';
import { createRepositories, type Repositories } from './store/repositories.js';
import { createLogger, type Logger } from './utils/logger.js';

export interface AppOptions {
  db?: Database;
  apiKey?: string;
  logger?: Logger;
  senders?: ChannelSenders;
  queueOptions?: NotificationQueueOptions;
  now?: () => Date;
  seedDate?: string;
}

export interface AppContext {
  app: Express;
  db: Database;
  repos: Repositories;
  queue: NotificationQueue;
  flights: FlightService;
  gateChanges: GateChangeService;
  passengers: PassengerService;
}

export function createApp(options: AppOptions = {}): AppContext {
  const logger = options.logger ?? createLogger();
  const now = options.now ?? (() => new Date());

  let db = options.db;
  if (!db) {
    db = createEmptyDatabase();
    migrateTo(db, LATEST_SCHEMA_VERSION);
    seedDatabase(db, options.seedDate);
  } else if (db.schemaVersion < LATEST_SCHEMA_VERSION) {
    const applied = migrateTo(db, LATEST_SCHEMA_VERSION);
    logger.info('db.migrated', { applied });
  }

  const repos = createRepositories(db);
  const queue = new NotificationQueue(
    repos.notifications,
    options.senders ?? createChannelSenders(logger),
    logger,
    { now, ...options.queueOptions },
  );
  const flights = new FlightService(repos, queue, logger, now);
  const gateChanges = new GateChangeService(repos, queue, logger, now);
  const passengers = new PassengerService(repos);
  const apiKeyGuard = requireApiKey(options.apiKey ?? 'dev-ops-key');

  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));
  app.use(requestId);
  app.use(requestLogger(logger));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', schemaVersion: db.schemaVersion });
  });
  app.use('/api/flights', flightRoutes({ flights, gateChanges, passengers, requireApiKey: apiKeyGuard }));
  app.use('/api/gates', gateScheduleRoutes({ flights }));
  app.use('/api', operationsRoutes({ flights, passengers, repos, requireApiKey: apiKeyGuard }));

  app.use(notFoundHandler);
  app.use(errorHandler(logger));

  return { app, db, repos, queue, flights, gateChanges, passengers };
}
