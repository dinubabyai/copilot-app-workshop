import { createApp } from './app.js';
import { loadConfig } from './config.js';
import { loadSnapshot, saveSnapshot } from './store/snapshot.js';
import { createLogger } from './utils/logger.js';

const config = loadConfig();
const logger = createLogger();
const db = config.dataFile ? loadSnapshot(config.dataFile) : undefined;
const { app, db: database, queue } = createApp({ db, apiKey: config.apiKey, logger });

const server = app.listen(config.port, () => {
  logger.info('server.started', { url: `http://localhost:${config.port}`, schemaVersion: database.schemaVersion });
});

async function shutdown(signal: string): Promise<void> {
  logger.info('server.stopping', { signal });
  server.close();
  await queue.drain();
  if (config.dataFile) saveSnapshot(database, config.dataFile);
  process.exit(0);
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
