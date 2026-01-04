/**
 * Configuration management
 */

import * as fs from 'fs';
import * as path from 'path';
import * as yaml from 'js-yaml';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

/**
 * Application configuration
 */
export interface AppConfig {
  kick: {
    channelName: string;
    pollInterval: number;
    apiBaseUrl: string;
    timeout: number;
    retryAttempts: number;
  };
  capture: {
    bufferDuration: number;
    segmentDuration: number;
    quality: string;
  };
  detection: {
    audio: {
      enabled: boolean;
      thresholdDb: number;
      windowSize: number;
    };
    chat: {
      enabled: boolean;
      thresholdMultiplier: number;
      windowSize: number;
    };
    correlation: {
      timeWindow: number;
      minScore: number;
    };
  };
  clip: {
    preRoll: number;
    postRoll: number;
    minDuration: number;
    maxDuration: number;
    cooldown: number;
  };
  storage: {
    basePath: string;
    retentionDays: number;
    maxDiskUsageGb: number;
  };
  logging: {
    level: string;
    file: string;
    rotation: string;
  };
}

/**
 * Default configuration
 */
const defaultConfig: AppConfig = {
  kick: {
    channelName: process.env.KICK_CHANNEL_NAME || '',
    pollInterval: 90000, // 90 seconds
    apiBaseUrl: 'https://kick.com/api/v2',
    timeout: 10000,
    retryAttempts: 3
  },
  capture: {
    bufferDuration: 600, // 10 minutes
    segmentDuration: 2,
    quality: 'best'
  },
  detection: {
    audio: {
      enabled: true,
      thresholdDb: -20,
      windowSize: 10
    },
    chat: {
      enabled: true,
      thresholdMultiplier: 2.0,
      windowSize: 10
    },
    correlation: {
      timeWindow: 5,
      minScore: 0.6
    }
  },
  clip: {
    preRoll: 10,
    postRoll: 20,
    minDuration: 20,
    maxDuration: 45,
    cooldown: 30
  },
  storage: {
    basePath: './data',
    retentionDays: 7,
    maxDiskUsageGb: 100
  },
  logging: {
    level: process.env.LOG_LEVEL || 'info',
    file: './logs/app.log',
    rotation: 'daily'
  }
};

/**
 * Load configuration from file or use defaults
 */
export function loadConfig(configPath?: string): AppConfig {
  // Start with defaults
  let config: AppConfig = { ...defaultConfig };

  // Try to load from YAML file
  if (configPath) {
    try {
      const fileContents = fs.readFileSync(configPath, 'utf8');
      const fileConfig = yaml.load(fileContents) as Partial<AppConfig>;
      config = mergeConfig(config, fileConfig);
    } catch (error) {
      console.warn(`Could not load config from ${configPath}, using defaults`);
    }
  } else {
    // Try default config paths
    const defaultPaths = [
      path.join(process.cwd(), 'config', 'config.yml'),
      path.join(process.cwd(), 'config.yml')
    ];

    for (const defaultPath of defaultPaths) {
      if (fs.existsSync(defaultPath)) {
        try {
          const fileContents = fs.readFileSync(defaultPath, 'utf8');
          const fileConfig = yaml.load(fileContents) as Partial<AppConfig>;
          config = mergeConfig(config, fileConfig);
          break;
        } catch (error) {
          // Continue to next path
        }
      }
    }
  }

  // Override with environment variables
  if (process.env.KICK_CHANNEL_NAME) {
    config.kick.channelName = process.env.KICK_CHANNEL_NAME;
  }

  // Validate required fields
  if (!config.kick.channelName) {
    throw new Error('KICK_CHANNEL_NAME is required in config or environment');
  }

  return config;
}

/**
 * Deep merge configurations
 */
function mergeConfig(base: AppConfig, override: Partial<AppConfig>): AppConfig {
  return {
    kick: { ...base.kick, ...override.kick },
    capture: { ...base.capture, ...override.capture },
    detection: {
      audio: { ...base.detection.audio, ...override.detection?.audio },
      chat: { ...base.detection.chat, ...override.detection?.chat },
      correlation: { ...base.detection.correlation, ...override.detection?.correlation }
    },
    clip: { ...base.clip, ...override.clip },
    storage: { ...base.storage, ...override.storage },
    logging: { ...base.logging, ...override.logging }
  };
}

/**
 * Global config instance
 */
let globalConfig: AppConfig | null = null;

/**
 * Get global configuration
 */
export function getConfig(): AppConfig {
  if (!globalConfig) {
    globalConfig = loadConfig();
  }
  return globalConfig;
}

/**
 * Set global configuration (for testing)
 */
export function setConfig(config: AppConfig): void {
  globalConfig = config;
}
