import { describe, expect, it } from 'vitest';
import { createLogger } from '../src/utils/logger.js';

describe('logger', () => {
  it('redacts passenger PII at any depth', () => {
    const lines: string[] = [];
    const logger = createLogger('debug', (l) => lines.push(l));
    logger.info('test', { passenger: { name: 'Priya Nair', pnr: 'ABC123', seat: '12A' } });
    const entry = JSON.parse(lines[0]!);
    expect(entry.passenger).toEqual({ name: '[REDACTED]', pnr: '[REDACTED]', seat: '12A' });
  });

  it('respects the minimum level', () => {
    const lines: string[] = [];
    createLogger('warn', (l) => lines.push(l)).info('ignored');
    expect(lines).toHaveLength(0);
  });
});
