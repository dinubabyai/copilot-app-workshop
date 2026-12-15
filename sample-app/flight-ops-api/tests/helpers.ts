import { createApp, type AppOptions } from '../src/app.js';
import type { ChannelSenders, OutboundMessage } from '../src/services/notificationChannels.js';
import { silentLogger } from '../src/utils/logger.js';

export const API_KEY = 'test-key';
export const SEED_DATE = '2026-12-16';
export const auth = { 'x-api-key': API_KEY };

export function recordingSenders(): ChannelSenders & { sent: OutboundMessage[] } {
  const sent: OutboundMessage[] = [];
  const record = async (msg: OutboundMessage) => {
    sent.push(msg);
  };
  return { sms: record, email: record, push: record, sent };
}

export function buildTestApp(overrides: AppOptions = {}) {
  const senders = recordingSenders();
  const ctx = createApp({
    apiKey: API_KEY,
    logger: silentLogger,
    seedDate: SEED_DATE,
    senders,
    now: () => new Date(`${SEED_DATE}T03:00:00.000Z`),
    ...overrides,
  });
  return { ...ctx, senders };
}

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
