/**
 * HLS Fetcher - Captures video segments from HLS stream using FFmpeg
 */

import { spawn, ChildProcess } from 'child_process';
import { EventEmitter } from 'events';
import * as fs from 'fs';
import * as path from 'path';
import { createLogger, Logger } from '../core/logger';
import {
  HLSFetcherConfig,
  HLSFetcherEvents,
  SegmentMetadata
} from '../core/types';

/**
 * HLSFetcher class
 * Captures HLS stream segments using FFmpeg
 */
export class HLSFetcher extends EventEmitter {
  private logger: Logger;
  private config: HLSFetcherConfig;
  private ffmpegProcess: ChildProcess | null = null;
  private isRunning = false;
  private segmentCounter = 0;
  private fileWatcher: fs.FSWatcher | null = null;
  private processedFiles: Set<string> = new Set();

  constructor(config: HLSFetcherConfig) {
    super();
    this.config = config;
    this.logger = createLogger('hls-fetcher');

    // Ensure output directory exists
    if (!fs.existsSync(config.outputDir)) {
      fs.mkdirSync(config.outputDir, { recursive: true });
      this.logger.info({ outputDir: config.outputDir }, 'Created output directory');
    }

    this.logger.info({
      outputDir: config.outputDir,
      segmentDuration: config.segmentDuration
    }, 'HLSFetcher initialized');
  }

  /**
   * Start capturing HLS stream
   */
  public async start(): Promise<void> {
    if (this.isRunning) {
      this.logger.warn('HLSFetcher already running');
      return;
    }

    this.logger.info({ hlsUrl: this.config.hlsUrl.substring(0, 50) + '...' }, 'Starting HLS capture');

    try {
      await this.startFFmpeg();
      this.startFileWatcher();
      this.isRunning = true;
      this.emit('started');
    } catch (error) {
      this.logger.error({ error: (error as Error).message }, 'Failed to start HLS capture');
      throw error;
    }
  }

  /**
   * Stop capturing
   */
  public async stop(): Promise<void> {
    if (!this.isRunning) {
      return;
    }

    this.logger.info('Stopping HLS capture');

    this.isRunning = false;

    // Stop file watcher
    if (this.fileWatcher) {
      this.fileWatcher.close();
      this.fileWatcher = null;
    }

    // Stop FFmpeg process
    if (this.ffmpegProcess) {
      this.ffmpegProcess.kill('SIGTERM');

      // Wait for process to exit
      await new Promise<void>((resolve) => {
        if (this.ffmpegProcess) {
          this.ffmpegProcess.on('exit', () => resolve());
          setTimeout(() => {
            if (this.ffmpegProcess && !this.ffmpegProcess.killed) {
              this.ffmpegProcess.kill('SIGKILL');
              resolve();
            }
          }, 5000);
        } else {
          resolve();
        }
      });

      this.ffmpegProcess = null;
    }

    this.emit('stopped');
    this.logger.info('HLS capture stopped');
  }

  /**
   * Get current segment count
   */
  public getSegmentCount(): number {
    return this.segmentCounter;
  }

  /**
   * Check if fetcher is running
   */
  public running(): boolean {
    return this.isRunning;
  }

  /**
   * Start FFmpeg process
   */
  private async startFFmpeg(): Promise<void> {
    const ffmpegPath = this.config.ffmpegPath || 'C:\\Users\\Trabajo\\AppData\\Local\\Microsoft\\WinGet\\Packages\\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\\ffmpeg-8.0.1-full_build\\bin\\ffmpeg.exe';

    const outputPattern = path.join(this.config.outputDir, 'segment_%05d.ts');

    // FFmpeg arguments
    const args = [
      '-user_agent', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      '-referer', 'https://kick.com/',
      '-headers', 'Origin: https://kick.com\r\n',
      '-i', this.config.hlsUrl,
      '-c', 'copy',
      '-f', 'segment',
      '-segment_time', this.config.segmentDuration.toString(),
      '-segment_format', 'mpegts',
      '-segment_list', path.join(this.config.outputDir, 'playlist.m3u8'),
      '-segment_list_flags', 'live',
      '-reset_timestamps', '1',
      '-y',
      outputPattern
    ];

    this.logger.debug({ args }, 'Starting FFmpeg with args');

    // Spawn FFmpeg process
    this.ffmpegProcess = spawn(ffmpegPath, args, {
      stdio: ['ignore', 'pipe', 'pipe']
    });

    // Handle stdout (FFmpeg progress)
    this.ffmpegProcess.stdout?.on('data', (data) => {
      const output = data.toString();
      this.logger.debug({ output: output.trim() }, 'FFmpeg stdout');
    });

    // Handle stderr (FFmpeg logs)
    this.ffmpegProcess.stderr?.on('data', (data) => {
      const output = data.toString();

      // FFmpeg outputs progress info to stderr
      if (output.includes('frame=') || output.includes('time=')) {
        this.logger.debug({ output: output.trim() }, 'FFmpeg progress');
      } else if (output.includes('error') || output.includes('Error')) {
        this.logger.error({ output: output.trim() }, 'FFmpeg error');
      }
    });

    // Handle process exit
    this.ffmpegProcess.on('exit', (code, signal) => {
      this.logger.info({ code, signal }, 'FFmpeg process exited');

      if (this.isRunning) {
        const error = new Error(`FFmpeg exited unexpectedly with code ${code}`);
        this.emit('error', error);
        this.isRunning = false;
      }
    });

    // Handle process errors
    this.ffmpegProcess.on('error', (error) => {
      this.logger.error({ error: error.message }, 'FFmpeg process error');
      this.emit('error', error);
      this.isRunning = false;
    });

    // Wait a bit to ensure FFmpeg started successfully
    await new Promise(resolve => setTimeout(resolve, 2000));

    if (!this.ffmpegProcess || this.ffmpegProcess.exitCode !== null) {
      throw new Error('FFmpeg failed to start');
    }

    this.logger.info('FFmpeg started successfully');
  }

  /**
   * Start watching for new segment files
   */
  private startFileWatcher(): void {
    this.fileWatcher = fs.watch(this.config.outputDir, (eventType, filename) => {
      if (!filename || eventType !== 'rename') {
        return;
      }

      // Only process .ts files
      if (!filename.endsWith('.ts')) {
        return;
      }

      // Avoid processing same file twice
      if (this.processedFiles.has(filename)) {
        return;
      }

      const filePath = path.join(this.config.outputDir, filename);

      // Wait a bit to ensure file is fully written
      setTimeout(() => {
        if (fs.existsSync(filePath)) {
          this.handleNewSegment(filename, filePath);
        }
      }, 500);
    });

    this.logger.debug({ outputDir: this.config.outputDir }, 'File watcher started');
  }

  /**
   * Handle new segment file
   */
  private handleNewSegment(filename: string, filePath: string): void {
    this.processedFiles.add(filename);
    this.segmentCounter++;

    const stats = fs.statSync(filePath);

    const segment: SegmentMetadata = {
      filename,
      path: filePath,
      timestamp: Date.now(),
      duration: this.config.segmentDuration,
      sequence: this.segmentCounter
    };

    this.logger.info({
      filename,
      sequence: this.segmentCounter,
      size: `${(stats.size / 1024 / 1024).toFixed(2)} MB`
    }, 'New segment captured');

    this.emit('segment:new', segment);
  }

  /**
   * TypeScript event emitter type safety
   */
  public on<K extends keyof HLSFetcherEvents>(
    event: K,
    listener: HLSFetcherEvents[K]
  ): this {
    return super.on(event, listener);
  }

  public emit<K extends keyof HLSFetcherEvents>(
    event: K,
    ...args: Parameters<HLSFetcherEvents[K]>
  ): boolean {
    return super.emit(event, ...args);
  }
}
