/**
 * Core types and interfaces for the stream processing system
 */

/**
 * Stream status
 */
export enum StreamStatus {
  OFFLINE = 'offline',
  ONLINE = 'online',
  UNKNOWN = 'unknown'
}

/**
 * Stream metadata from Kick API
 */
export interface StreamMetadata {
  channelId: string;
  channelName: string;
  isLive: boolean;
  title?: string;
  viewers?: number;
  hlsUrl?: string;
  chatRoomId?: string;
  category?: string;
  startedAt?: string;
}

/**
 * Stream detector events
 */
export interface StreamDetectorEvents {
  'status:online': (metadata: StreamMetadata) => void;
  'status:offline': (channelName: string) => void;
  'status:change': (status: StreamStatus, metadata?: StreamMetadata) => void;
  'error': (error: Error) => void;
  'poll': (channelName: string) => void;
}

/**
 * Configuration for stream detector
 */
export interface StreamDetectorConfig {
  channelName: string;
  pollInterval: number; // milliseconds
  retryAttempts: number;
  retryDelay: number; // milliseconds
}

/**
 * Kick API response structure
 */
export interface KickChannelResponse {
  id: number;
  user_id: number;
  slug: string;
  is_banned: boolean;
  playback_url: string;
  livestream?: {
    id: number;
    slug: string;
    channel_id: number;
    session_title: string;
    is_live: boolean;
    start_time: string;
    viewer_count: number;
    categories?: Array<{
      name: string;
      slug: string;
    }>;
  };
  chatroom?: {
    id: number;
  };
}

/**
 * HLS Fetcher configuration
 */
export interface HLSFetcherConfig {
  hlsUrl: string;
  outputDir: string;
  segmentDuration: number;
  quality?: string;
  ffmpegPath?: string;
}

/**
 * Segment metadata
 */
export interface SegmentMetadata {
  filename: string;
  path: string;
  timestamp: number;
  duration: number;
  sequence: number;
}

/**
 * HLS Fetcher events
 */
export interface HLSFetcherEvents {
  'segment:new': (segment: SegmentMetadata) => void;
  'started': () => void;
  'stopped': () => void;
  'error': (error: Error) => void;
}

/**
 * Buffer Manager configuration
 */
export interface BufferManagerConfig {
  bufferDuration: number; // seconds
  maxDiskUsageGB?: number;
  cleanupInterval?: number; // milliseconds
}

/**
 * Time range for segment extraction
 */
export interface TimeRange {
  start: number; // timestamp in ms
  end: number; // timestamp in ms
}

/**
 * Buffer Manager events
 */
export interface BufferManagerEvents {
  'segment:added': (segment: SegmentMetadata) => void;
  'segment:removed': (segment: SegmentMetadata) => void;
  'cleanup:completed': (removedCount: number) => void;
  'disk:warning': (usageGB: number, maxGB: number) => void;
}
