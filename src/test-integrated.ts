/**
 * Integrated test - StreamDetector + HLSFetcher + BufferManager
 * Automatically starts capture when stream goes online
 */

import * as path from 'path';
import { StreamDetector } from './detection/stream-detector';
import { HLSFetcher } from './capture/hls-fetcher';
import { BufferManager } from './capture/buffer-manager';
import { getConfig } from './core/config';
import { createLogger } from './core/logger';

const logger = createLogger('integrated-test');

async function main() {
  logger.info('=== Integrated System Test ===\n');
  logger.info('StreamDetector + HLSFetcher + BufferManager\n');

  // Load configuration
  const config = getConfig();

  logger.info({
    channelName: config.kick.channelName,
    pollInterval: config.kick.pollInterval,
    segmentDuration: config.capture.segmentDuration,
    bufferDuration: config.capture.bufferDuration
  }, 'Configuration loaded');

  // Create detector
  const detector = new StreamDetector({
    channelName: config.kick.channelName,
    pollInterval: config.kick.pollInterval,
    retryAttempts: config.kick.retryAttempts,
    retryDelay: 5000
  });

  // Store active components
  let activeFetcher: HLSFetcher | null = null;
  let activeBuffer: BufferManager | null = null;

  // Listen to detector events
  detector.on('status:online', async (metadata) => {
    logger.info({
      channelName: metadata.channelName,
      title: metadata.title,
      viewers: metadata.viewers
    }, '🟢 STREAM ONLINE - Starting capture');

    if (!metadata.hlsUrl) {
      logger.error('No HLS URL available');
      return;
    }

    // Stop previous components if exist
    if (activeFetcher && activeFetcher.running()) {
      await activeFetcher.stop();
    }
    if (activeBuffer && activeBuffer.running()) {
      activeBuffer.stop();
    }

    // Create output directory for this stream
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const outputDir = path.join(
      config.storage.basePath,
      'buffers',
      metadata.channelName,
      timestamp
    );

    // Create buffer manager
    activeBuffer = new BufferManager({
      bufferDuration: config.capture.bufferDuration,
      maxDiskUsageGB: config.storage.maxDiskUsageGb,
      cleanupInterval: 30000 // Check every 30 seconds
    });

    // Listen to buffer events
    activeBuffer.on('segment:removed', (segment) => {
      logger.debug({
        filename: segment.filename
      }, '🗑️  Old segment removed from buffer');
    });

    activeBuffer.on('cleanup:completed', (count) => {
      logger.info({
        removedCount: count
      }, '🧹 Buffer cleanup completed');
    });

    activeBuffer.on('disk:warning', (usageGB, maxGB) => {
      logger.warn({
        usageGB: usageGB.toFixed(2),
        maxGB
      }, '⚠️  Disk usage warning');
    });

    // Start buffer manager
    activeBuffer.start();

    // Create new fetcher
    activeFetcher = new HLSFetcher({
      hlsUrl: metadata.hlsUrl,
      outputDir,
      segmentDuration: config.capture.segmentDuration
    });

    // Listen to fetcher events
    activeFetcher.on('started', () => {
      logger.info('✅ Capture started');
    });

    activeFetcher.on('segment:new', (segment) => {
      logger.info({
        sequence: segment.sequence,
        filename: segment.filename
      }, '📹 New segment captured');

      // Add segment to buffer
      if (activeBuffer) {
        activeBuffer.addSegment(segment);
      }
    });

    activeFetcher.on('error', (error) => {
      logger.error({ error: error.message }, '❌ Capture error');
    });

    activeFetcher.on('stopped', () => {
      logger.info('⏹️  Capture stopped');
    });

    // Start capture
    try {
      await activeFetcher.start();
    } catch (error) {
      logger.error({ error: (error as Error).message }, 'Failed to start capture');
    }
  });

  detector.on('status:offline', async (channelName) => {
    logger.info({ channelName }, '🔴 STREAM OFFLINE - Stopping capture');

    if (activeFetcher && activeFetcher.running()) {
      const segmentCount = activeFetcher.getSegmentCount();

      await activeFetcher.stop();
      activeFetcher = null;

      logger.info({
        totalSegments: segmentCount,
        duration: `~${segmentCount * config.capture.segmentDuration}s`
      }, 'Stream session completed');
    }

    // Stop buffer manager
    if (activeBuffer && activeBuffer.running()) {
      const bufferStats = activeBuffer.getStats();
      activeBuffer.stop();
      activeBuffer = null;

      logger.info({
        bufferedSegments: bufferStats.segmentCount,
        bufferDuration: `${bufferStats.bufferDurationSeconds.toFixed(1)}s`
      }, 'Buffer manager stopped');
    }
  });

  detector.on('error', (error) => {
    logger.error({ error: error.message }, '❌ Detector error');
  });

  // Start detector
  logger.info('Starting stream detection...');
  logger.info('Waiting for stream to go online...\n');
  detector.start();

  // Status reporting
  setInterval(() => {
    const status = detector.getStatus();
    const metadata = detector.getMetadata();

    if (activeFetcher && activeFetcher.running()) {
      const bufferStats = activeBuffer?.getStats();

      logger.info({
        status,
        viewers: metadata?.viewers,
        segmentsCaptured: activeFetcher.getSegmentCount(),
        bufferedSegments: bufferStats?.segmentCount || 0,
        bufferDuration: bufferStats ? `${bufferStats.bufferDurationSeconds.toFixed(1)}s` : '0s'
      }, '📊 Status');
    } else {
      logger.info({ status }, '📊 Status (waiting for stream)');
    }
  }, 60000); // Log every 60 seconds

  // Graceful shutdown
  process.on('SIGINT', async () => {
    logger.info('\n🛑 Shutting down...');

    detector.stop();

    if (activeFetcher && activeFetcher.running()) {
      await activeFetcher.stop();
    }

    if (activeBuffer && activeBuffer.running()) {
      activeBuffer.stop();
    }

    logger.info('✅ Shutdown complete');
    process.exit(0);
  });
}

main().catch((error) => {
  logger.error({ error: error.message }, 'Fatal error');
  process.exit(1);
});
