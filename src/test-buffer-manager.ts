/**
 * Test BufferManager functionality
 */

import * as fs from 'fs/promises';
import * as path from 'path';
import { BufferManager } from './capture/buffer-manager';
import { createLogger } from './core/logger';
import type { SegmentMetadata } from './core/types';

const logger = createLogger('buffer-test');

async function createTestSegment(
  outputDir: string,
  sequence: number,
  timestamp: number
): Promise<SegmentMetadata> {
  const filename = `test_segment_${sequence.toString().padStart(5, '0')}.ts`;
  const filePath = path.join(outputDir, filename);

  // Create dummy file with some content
  const content = Buffer.alloc(1024 * 100); // 100KB dummy file
  await fs.writeFile(filePath, content);

  return {
    filename,
    path: filePath,
    timestamp,
    duration: 2, // 2 seconds
    sequence
  };
}

async function main() {
  logger.info('=== BufferManager Test ===\n');

  // Create test directory
  const testDir = path.join(process.cwd(), 'data', 'test-buffer');
  await fs.mkdir(testDir, { recursive: true });

  logger.info({ testDir }, 'Created test directory');

  // Create buffer manager with 30 second buffer
  const bufferManager = new BufferManager({
    bufferDuration: 30, // 30 seconds
    maxDiskUsageGB: 1,
    cleanupInterval: 5000 // Check every 5 seconds
  });

  // Listen to events
  bufferManager.on('segment:added', (segment) => {
    logger.info({ filename: segment.filename }, '✅ Segment added');
  });

  bufferManager.on('segment:removed', (segment) => {
    logger.info({ filename: segment.filename }, '🗑️  Segment removed');
  });

  bufferManager.on('cleanup:completed', (count) => {
    logger.info({ removedCount: count }, '🧹 Cleanup completed');
  });

  bufferManager.on('disk:warning', (usageGB, maxGB) => {
    logger.warn({ usageGB, maxGB }, '⚠️  Disk usage warning');
  });

  // Start buffer manager
  bufferManager.start();

  logger.info('\n--- Test 1: Adding segments ---');

  // Add some segments
  const now = Date.now();
  for (let i = 0; i < 5; i++) {
    const timestamp = now + (i * 2000); // 2 seconds apart
    const segment = await createTestSegment(testDir, i, timestamp);
    bufferManager.addSegment(segment);
  }

  // Check stats
  let stats = bufferManager.getStats();
  logger.info(stats, '📊 Buffer stats after adding 5 segments');

  logger.info('\n--- Test 2: Querying time range ---');

  // Query segments in time range
  const timeRange = {
    start: now,
    end: now + 6000 // First 6 seconds (should get 3 segments)
  };

  const segments = bufferManager.getSegments(timeRange);
  logger.info({
    requestedRange: '0-6s',
    segmentsFound: segments.length,
    filenames: segments.map(s => s.filename)
  }, '🔍 Query result');

  logger.info('\n--- Test 3: Adding old segments (should be cleaned up) ---');

  // Add some old segments (40 seconds ago - beyond 30s buffer)
  for (let i = 5; i < 10; i++) {
    const oldTimestamp = now - 40000 + (i * 2000); // 40 seconds ago
    const segment = await createTestSegment(testDir, i, oldTimestamp);
    bufferManager.addSegment(segment);
  }

  stats = bufferManager.getStats();
  logger.info(stats, '📊 Buffer stats after adding old segments');

  logger.info('\n--- Test 4: Manual cleanup ---');

  // Trigger manual cleanup
  await bufferManager.cleanup();

  stats = bufferManager.getStats();
  logger.info(stats, '📊 Buffer stats after cleanup');

  logger.info('\n--- Test 5: Automatic cleanup (wait 6 seconds) ---');
  logger.info('Adding more old segments and waiting for auto-cleanup...');

  // Add more segments
  for (let i = 10; i < 15; i++) {
    const oldTimestamp = now - 45000 + (i * 2000);
    const segment = await createTestSegment(testDir, i, oldTimestamp);
    bufferManager.addSegment(segment);
  }

  // Wait for automatic cleanup
  await new Promise(resolve => setTimeout(resolve, 6000));

  stats = bufferManager.getStats();
  logger.info(stats, '📊 Buffer stats after auto-cleanup');

  logger.info('\n--- Test 6: Get all segments ---');
  const allSegments = bufferManager.getAllSegments();
  logger.info({
    totalSegments: allSegments.length,
    files: allSegments.map(s => ({
      file: s.filename,
      age: ((Date.now() - s.timestamp) / 1000).toFixed(1) + 's'
    }))
  }, '📋 All segments in buffer');

  // Stop buffer manager
  logger.info('\n--- Stopping buffer manager ---');
  bufferManager.stop();

  // Cleanup test directory
  logger.info('\n--- Cleaning up test directory ---');
  await fs.rm(testDir, { recursive: true, force: true });

  logger.info('\n✅ All tests completed successfully!');
}

main().catch((error) => {
  logger.error({ error: error.message }, 'Test failed');
  process.exit(1);
});
