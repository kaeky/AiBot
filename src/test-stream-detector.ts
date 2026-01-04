/**
 * Test script for StreamDetector
 * Monitors stream status and logs all events
 */

import { StreamDetector } from './detection/stream-detector';
import { getConfig } from './core/config';
import { createLogger } from './core/logger';

const logger = createLogger('test');

async function main() {
  logger.info('=== Stream Detector Test ===\n');

  // Load configuration
  const config = getConfig();

  logger.info({
    channelName: config.kick.channelName,
    pollInterval: config.kick.pollInterval
  }, 'Configuration loaded');

  // Create detector
  const detector = new StreamDetector({
    channelName: config.kick.channelName,
    pollInterval: config.kick.pollInterval,
    retryAttempts: config.kick.retryAttempts,
    retryDelay: 5000
  });

  // Listen to events
  detector.on('poll', (channelName) => {
    logger.debug({ channelName }, 'Polling stream status...');
  });

  detector.on('status:online', (metadata) => {
    logger.info({
      channelName: metadata.channelName,
      title: metadata.title,
      viewers: metadata.viewers,
      category: metadata.category,
      hlsUrl: metadata.hlsUrl?.substring(0, 50) + '...'
    }, '🟢 STREAM IS ONLINE');
  });

  detector.on('status:offline', (channelName) => {
    logger.info({ channelName }, '🔴 STREAM IS OFFLINE');
  });

  detector.on('status:change', (status, metadata) => {
    logger.info({
      status,
      title: metadata?.title,
      viewers: metadata?.viewers
    }, '📡 Status changed');
  });

  detector.on('error', (error) => {
    logger.error({ error: error.message }, '❌ Error occurred');
  });

  // Start detector
  logger.info('Starting detector... (Press Ctrl+C to stop)\n');
  detector.start();

  // Graceful shutdown
  process.on('SIGINT', () => {
    logger.info('\nStopping detector...');
    detector.stop();
    process.exit(0);
  });

  // Keep process alive
  setInterval(() => {
    const status = detector.getStatus();
    const metadata = detector.getMetadata();

    logger.info({
      status,
      isLive: metadata?.isLive,
      viewers: metadata?.viewers
    }, 'Current state');
  }, 30000); // Log state every 30 seconds
}

main().catch((error) => {
  logger.error({ error: error.message }, 'Fatal error');
  process.exit(1);
});
