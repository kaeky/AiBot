/**
 * Stream Detector - Monitors Kick API for stream status changes
 */

import axios, { AxiosInstance } from 'axios';
import { EventEmitter } from 'events';
import { createLogger, Logger } from '../core/logger';
import {
  StreamStatus,
  StreamMetadata,
  StreamDetectorConfig,
  StreamDetectorEvents,
  KickChannelResponse
} from '../core/types';

/**
 * StreamDetector class
 * Polls Kick API to detect when a stream goes online/offline
 */
export class StreamDetector extends EventEmitter {
  private logger: Logger;
  private config: StreamDetectorConfig;
  private httpClient: AxiosInstance;
  private pollTimer: NodeJS.Timeout | null = null;
  private currentStatus: StreamStatus = StreamStatus.UNKNOWN;
  private currentMetadata: StreamMetadata | null = null;
  private isRunning = false;
  private consecutiveErrors = 0;

  constructor(config: StreamDetectorConfig) {
    super();
    this.config = config;
    this.logger = createLogger('stream-detector');

    // Create HTTP client with timeout
    this.httpClient = axios.create({
      timeout: 10000,
      headers: {
        'Accept': 'application/json',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    });

    this.logger.info({
      channelName: config.channelName,
      pollInterval: config.pollInterval
    }, 'StreamDetector initialized');
  }

  /**
   * Start polling for stream status
   */
  public start(): void {
    if (this.isRunning) {
      this.logger.warn('StreamDetector already running');
      return;
    }

    this.isRunning = true;
    this.logger.info('Starting stream detection');

    // Do immediate check
    this.checkStreamStatus();

    // Schedule periodic checks
    this.pollTimer = setInterval(
      () => this.checkStreamStatus(),
      this.config.pollInterval
    );
  }

  /**
   * Stop polling
   */
  public stop(): void {
    if (!this.isRunning) {
      return;
    }

    this.isRunning = false;

    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }

    this.logger.info('Stopped stream detection');
  }

  /**
   * Get current stream status
   */
  public getStatus(): StreamStatus {
    return this.currentStatus;
  }

  /**
   * Get current stream metadata
   */
  public getMetadata(): StreamMetadata | null {
    return this.currentMetadata;
  }

  /**
   * Check stream status (main polling logic)
   */
  private async checkStreamStatus(): Promise<void> {
    try {
      this.emit('poll', this.config.channelName);

      const metadata = await this.fetchStreamData();
      const newStatus = metadata.isLive ? StreamStatus.ONLINE : StreamStatus.OFFLINE;

      // Detect status change
      if (newStatus !== this.currentStatus) {
        this.handleStatusChange(newStatus, metadata);
      }

      // Update current state
      this.currentStatus = newStatus;
      this.currentMetadata = metadata;

      // Reset error counter on success
      this.consecutiveErrors = 0;

    } catch (error) {
      this.handleError(error as Error);
    }
  }

  /**
   * Fetch stream data from Kick API
   */
  private async fetchStreamData(): Promise<StreamMetadata> {
    const url = `https://kick.com/api/v2/channels/${this.config.channelName}`;

    this.logger.debug({ url }, 'Fetching stream data');

    const response = await this.httpClient.get<KickChannelResponse>(url);
    const data = response.data;

    // Parse response into StreamMetadata
    const metadata: StreamMetadata = {
      channelId: data.id.toString(),
      channelName: data.slug,
      isLive: data.livestream?.is_live || false,
      hlsUrl: data.playback_url,
      chatRoomId: data.chatroom?.id.toString()
    };

    // Add livestream data if online
    if (data.livestream && data.livestream.is_live) {
      metadata.title = data.livestream.session_title;
      metadata.viewers = data.livestream.viewer_count;
      metadata.startedAt = data.livestream.start_time;
      metadata.category = data.livestream.categories?.[0]?.name;
    }

    this.logger.debug({
      channelName: metadata.channelName,
      isLive: metadata.isLive,
      viewers: metadata.viewers
    }, 'Stream data fetched');

    return metadata;
  }

  /**
   * Handle status change
   */
  private handleStatusChange(newStatus: StreamStatus, metadata: StreamMetadata): void {
    this.logger.info({
      oldStatus: this.currentStatus,
      newStatus,
      channelName: this.config.channelName,
      title: metadata.title,
      viewers: metadata.viewers
    }, 'Stream status changed');

    // Emit specific events
    if (newStatus === StreamStatus.ONLINE) {
      this.emit('status:online', metadata);
    } else if (newStatus === StreamStatus.OFFLINE) {
      this.emit('status:offline', this.config.channelName);
    }

    // Emit general change event
    this.emit('status:change', newStatus, metadata);
  }

  /**
   * Handle errors with retry logic
   */
  private handleError(error: Error): void {
    this.consecutiveErrors++;

    this.logger.error({
      error: error.message,
      consecutiveErrors: this.consecutiveErrors,
      channelName: this.config.channelName
    }, 'Error checking stream status');

    // Emit error event
    this.emit('error', error);

    // Stop polling if too many consecutive errors
    if (this.consecutiveErrors >= this.config.retryAttempts) {
      this.logger.error({
        maxAttempts: this.config.retryAttempts
      }, 'Max retry attempts reached, stopping detector');
      this.stop();
    }
  }

  /**
   * TypeScript event emitter type safety
   */
  public on<K extends keyof StreamDetectorEvents>(
    event: K,
    listener: StreamDetectorEvents[K]
  ): this {
    return super.on(event, listener);
  }

  public emit<K extends keyof StreamDetectorEvents>(
    event: K,
    ...args: Parameters<StreamDetectorEvents[K]>
  ): boolean {
    return super.emit(event, ...args);
  }
}
