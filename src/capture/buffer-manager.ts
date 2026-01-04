/**
 * Buffer Manager - Maintains circular buffer of video segments
 * Automatically cleans up old segments and manages disk usage
 */

import { EventEmitter } from 'events';
import * as fs from 'fs/promises';
import * as path from 'path';
import { createLogger } from '../core/logger';
import type {
  BufferManagerConfig,
  BufferManagerEvents,
  SegmentMetadata,
  TimeRange
} from '../core/types';

export class BufferManager extends EventEmitter {
  private logger = createLogger('buffer-manager');
  private config: BufferManagerConfig;
  private segments: Map<number, SegmentMetadata> = new Map();
  private cleanupTimer: NodeJS.Timeout | null = null;
  private isRunning = false;

  constructor(config: BufferManagerConfig) {
    super();
    this.config = config;
  }

  /**
   * Type-safe event emitter
   */
  public on<K extends keyof BufferManagerEvents>(
    event: K,
    listener: BufferManagerEvents[K]
  ): this {
    return super.on(event, listener);
  }

  public emit<K extends keyof BufferManagerEvents>(
    event: K,
    ...args: Parameters<BufferManagerEvents[K]>
  ): boolean {
    return super.emit(event, ...args);
  }

  /**
   * Start buffer management
   */
  public start(): void {
    if (this.isRunning) {
      this.logger.warn('BufferManager already running');
      return;
    }

    this.isRunning = true;
    this.logger.info({
      bufferDuration: this.config.bufferDuration,
      maxDiskUsageGB: this.config.maxDiskUsageGB,
      cleanupInterval: this.config.cleanupInterval
    }, 'Starting buffer manager');

    // Start cleanup interval
    const cleanupInterval = this.config.cleanupInterval || 30000; // Default 30s
    this.cleanupTimer = setInterval(() => {
      this.cleanup().catch(error => {
        this.logger.error({ error: error.message }, 'Cleanup failed');
      });
    }, cleanupInterval);
  }

  /**
   * Stop buffer management
   */
  public stop(): void {
    if (!this.isRunning) {
      return;
    }

    this.isRunning = false;

    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer);
      this.cleanupTimer = null;
    }

    this.logger.info('Buffer manager stopped');
  }

  /**
   * Add new segment to buffer
   */
  public addSegment(segment: SegmentMetadata): void {
    this.segments.set(segment.timestamp, segment);

    this.logger.debug({
      filename: segment.filename,
      timestamp: segment.timestamp,
      sequence: segment.sequence,
      totalSegments: this.segments.size
    }, 'Segment added to buffer');

    this.emit('segment:added', segment);
  }

  /**
   * Get segments within time range
   * @param timeRange Start and end timestamps in milliseconds
   * @returns Array of segments sorted by timestamp
   */
  public getSegments(timeRange: TimeRange): SegmentMetadata[] {
    const result: SegmentMetadata[] = [];

    for (const segment of this.segments.values()) {
      // Check if segment overlaps with requested time range
      const segmentEnd = segment.timestamp + (segment.duration * 1000);

      if (segment.timestamp <= timeRange.end && segmentEnd >= timeRange.start) {
        result.push(segment);
      }
    }

    // Sort by timestamp
    result.sort((a, b) => a.timestamp - b.timestamp);

    this.logger.debug({
      requestedRange: {
        start: new Date(timeRange.start).toISOString(),
        end: new Date(timeRange.end).toISOString()
      },
      segmentsFound: result.length
    }, 'Segments retrieved from buffer');

    return result;
  }

  /**
   * Get all segments currently in buffer
   */
  public getAllSegments(): SegmentMetadata[] {
    return Array.from(this.segments.values()).sort((a, b) => a.timestamp - b.timestamp);
  }

  /**
   * Get buffer statistics
   */
  public getStats() {
    const segments = Array.from(this.segments.values());

    if (segments.length === 0) {
      return {
        segmentCount: 0,
        oldestTimestamp: null,
        newestTimestamp: null,
        bufferDurationSeconds: 0
      };
    }

    const timestamps = segments.map(s => s.timestamp);
    const oldest = Math.min(...timestamps);
    const newest = Math.max(...timestamps);
    const bufferDuration = (newest - oldest) / 1000; // Convert to seconds

    return {
      segmentCount: segments.length,
      oldestTimestamp: oldest,
      newestTimestamp: newest,
      bufferDurationSeconds: bufferDuration
    };
  }

  /**
   * Cleanup old segments beyond buffer duration
   */
  public async cleanup(): Promise<void> {
    const now = Date.now();
    const maxAge = this.config.bufferDuration * 1000; // Convert to milliseconds
    const cutoffTime = now - maxAge;

    const segmentsToRemove: SegmentMetadata[] = [];

    // Find segments older than buffer duration
    for (const segment of this.segments.values()) {
      if (segment.timestamp < cutoffTime) {
        segmentsToRemove.push(segment);
      }
    }

    if (segmentsToRemove.length === 0) {
      return;
    }

    // Remove segments from map and delete files
    let removedCount = 0;
    for (const segment of segmentsToRemove) {
      try {
        // Delete file
        await fs.unlink(segment.path);

        // Remove from map
        this.segments.delete(segment.timestamp);

        this.emit('segment:removed', segment);
        removedCount++;

        this.logger.debug({
          filename: segment.filename,
          age: ((now - segment.timestamp) / 1000).toFixed(1) + 's'
        }, 'Segment removed from buffer');

      } catch (error) {
        this.logger.error({
          filename: segment.filename,
          error: (error as Error).message
        }, 'Failed to remove segment');
      }
    }

    if (removedCount > 0) {
      this.logger.info({
        removedCount,
        remainingSegments: this.segments.size
      }, 'Cleanup completed');

      this.emit('cleanup:completed', removedCount);
    }

    // Check disk usage if configured
    if (this.config.maxDiskUsageGB) {
      await this.checkDiskUsage();
    }
  }

  /**
   * Check disk usage and emit warning if exceeded
   */
  private async checkDiskUsage(): Promise<void> {
    if (!this.config.maxDiskUsageGB) {
      return;
    }

    const segments = Array.from(this.segments.values());
    if (segments.length === 0) {
      return;
    }

    let totalBytes = 0;

    for (const segment of segments) {
      try {
        const stats = await fs.stat(segment.path);
        totalBytes += stats.size;
      } catch (error) {
        // File might have been deleted, skip
        continue;
      }
    }

    const usageGB = totalBytes / (1024 * 1024 * 1024);
    const maxGB = this.config.maxDiskUsageGB;

    if (usageGB > maxGB) {
      this.logger.warn({
        usageGB: usageGB.toFixed(2),
        maxGB,
        segmentCount: segments.length
      }, 'Disk usage exceeded limit');

      this.emit('disk:warning', usageGB, maxGB);
    }
  }

  /**
   * Clear all segments (emergency cleanup)
   */
  public async clearAll(): Promise<void> {
    const segments = Array.from(this.segments.values());

    this.logger.warn({
      segmentCount: segments.length
    }, 'Clearing all segments');

    for (const segment of segments) {
      try {
        await fs.unlink(segment.path);
        this.segments.delete(segment.timestamp);
        this.emit('segment:removed', segment);
      } catch (error) {
        this.logger.error({
          filename: segment.filename,
          error: (error as Error).message
        }, 'Failed to delete segment');
      }
    }

    this.logger.info('All segments cleared');
  }

  /**
   * Check if buffer is running
   */
  public running(): boolean {
    return this.isRunning;
  }
}
