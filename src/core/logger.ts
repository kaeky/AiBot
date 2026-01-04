/**
 * Structured logging utility using Pino
 */

import pino from 'pino';
import * as path from 'path';
import * as fs from 'fs';

// Ensure logs directory exists
const logsDir = path.join(process.cwd(), 'logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

/**
 * Create a logger instance
 */
export function createLogger(name: string) {
  const isDevelopment = process.env.NODE_ENV !== 'production';
  const logLevel = process.env.LOG_LEVEL || 'info';

  // Console transport for development
  const consoleTransport = pino.transport({
    target: 'pino-pretty',
    options: {
      colorize: true,
      translateTime: 'HH:MM:ss',
      ignore: 'pid,hostname'
    }
  });

  // File transport for all environments
  const fileTransport = pino.destination({
    dest: path.join(logsDir, 'app.log'),
    sync: false
  });

  const logger = isDevelopment
    ? pino({ name, level: logLevel }, consoleTransport)
    : pino({ name, level: logLevel }, fileTransport);

  return logger;
}

/**
 * Default logger instance
 */
export const logger = createLogger('aibot');

/**
 * Logger type
 */
export type Logger = ReturnType<typeof createLogger>;
