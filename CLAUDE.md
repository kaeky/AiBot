# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

AiBot is an automated stream clipping system for Kick (initially planned for Twitch, pivoted to Kick). The system detects significant moments in live streams and automatically generates clips without human intervention.

**Current Phase:** MVP - Proof of Concept
**Target Platform:** Kick
**Timeline:** 8 weeks

## Quick Commands

### Development
```bash
# Build TypeScript
npm run build

# Run individual test suites
npm run test:kick              # Test Kick API integration
npm run test:detector          # Test stream detection
npm run test:buffer            # Test buffer manager
npm run test:integrated        # Run integrated system test

# Start the system
npm start                      # Compile and run integrated test

# Development mode with auto-compile
npm run dev

# Clean build artifacts
npm run clean
```

### FFmpeg Location
The project uses FFmpeg for HLS capture. The hardcoded path is:
```
C:\Users\Trabajo\AppData\Local\Microsoft\WinGet\Packages\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\ffmpeg-8.0.1-full_build\bin\ffmpeg.exe
```
Located in: `src/capture/hls-fetcher.ts:130`

## Architecture

### System Flow
```
Kick Channel → StreamDetector → HLS Fetcher → Buffer Manager → [Audio/Chat Analysis] → Event Correlator → Clip Generator
```

### Core Components

1. **StreamDetector** (`src/detection/stream-detector.ts`)
   - Polls Kick API every 90 seconds to detect stream status
   - Uses unofficial Kick API: `https://kick.com/api/v2/channels/{channelName}`
   - Emits events: `status:online`, `status:offline`, `status:change`, `error`, `poll`
   - Implements retry logic with configurable attempts

2. **HLSFetcher** (`src/capture/hls-fetcher.ts`)
   - Captures HLS stream segments using FFmpeg
   - Uses file watcher to detect new segment files
   - Spawns FFmpeg process with proper headers for Kick compatibility
   - Emits events: `started`, `stopped`, `segment:new`, `error`

3. **BufferManager** (`src/capture/buffer-manager.ts`)
   - Maintains circular buffer of video segments (default 10 minutes)
   - Automatic cleanup of old segments based on configured duration
   - Provides time-range based segment retrieval
   - Emits events: `segment:added`, `segment:removed`, `cleanup:completed`, `disk:warning`

4. **Configuration** (`src/core/config.ts`)
   - Centralized config management with YAML support
   - Environment variable overrides via dotenv
   - Hierarchical config structure: kick, capture, detection, clip, storage, logging
   - Config loaded from `config/config.yml` or `config.yml` with defaults

5. **Logger** (`src/core/logger.ts`)
   - Structured logging using Pino
   - Configured for pretty-printing in development

6. **Types** (`src/core/types.ts`)
   - Centralized TypeScript interfaces and enums
   - Event definitions for all emitters

### Event-Driven Architecture

All major components extend EventEmitter and use type-safe event handlers:
```typescript
detector.on('status:online', (metadata: StreamMetadata) => { ... });
fetcher.on('segment:new', (segment: SegmentMetadata) => { ... });
buffer.on('cleanup:completed', (removedCount: number) => { ... });
```

## Important Implementation Details

### Kick API Integration
- **No official API exists** - using reverse-engineered endpoints
- **High risk of breaking** - API format can change without notice
- User-Agent spoofing required: `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36`
- Conservative polling interval (90s) to avoid rate limiting

### HLS Capture Requirements
FFmpeg must be invoked with specific headers for Kick:
- `user_agent`: Browser user agent
- `referer`: https://kick.com/
- `headers`: `Origin: https://kick.com`

Segment output pattern: `segment_%05d.ts`

### Buffer Management
- Segments stored with timestamp as key
- Cleanup runs on configurable interval (default 30s)
- Time ranges use millisecond timestamps
- Segments sorted by timestamp when retrieved

### Configuration Priority
1. Environment variables (highest priority)
2. YAML config file
3. Default values (lowest priority)

Required environment variable: `KICK_CHANNEL_NAME`

## Data Structure

```
data/
├── buffers/           # Temporary segment storage
│   └── {channelName}/
│       └── {timestamp}/
│           ├── segment_00001.ts
│           ├── segment_00002.ts
│           └── playlist.m3u8
└── clips/             # Generated clips (future)
```

## Current Development Status

**Completed (Week 1-2):**
- ✅ Stream detection via Kick API
- ✅ HLS capture with FFmpeg
- ✅ Buffer management with circular cleanup
- ✅ Integrated test showing full pipeline

**Not Yet Implemented:**
- ❌ Audio analysis (FFmpeg audio extraction + RMS calculation)
- ❌ Chat analysis (Pusher WebSocket integration)
- ❌ Event correlation (combining audio + chat signals)
- ❌ Clip generation (FFmpeg concatenation)
- ❌ Orchestrator state machine
- ❌ Production deployment features

See `docs/06-MVP-SCOPE.md` for complete feature checklist.

## Critical Risks

1. **Kick API instability** - Unofficial API can break at any time. Monitor for 404/403 errors.
2. **Rate limiting** - Conservative polling required. Default 90s interval in config.
3. **FFmpeg crashes** - Process monitoring and restart logic essential.
4. **Disk usage** - Buffer cleanup must run reliably to prevent disk exhaustion.

## Configuration Files

- `.env` - Sensitive configuration (channel name, log level)
- `config/config.yml` - Full configuration (not yet implemented, uses defaults)
- `tsconfig.json` - TypeScript: ES2020, CommonJS, strict mode

## Testing Strategy

Each major component has a dedicated test file:
- `src/test-kick-api.ts` - Verify Kick API connectivity
- `src/test-stream-detector.ts` - Test stream polling
- `src/test-buffer-manager.ts` - Test buffer operations
- `src/test-integrated.ts` - Full system integration

Run tests with npm scripts. Tests require actual Kick channel (configured via .env).

## Next Steps (Per Documentation)

**Week 3-4:** Audio and Chat Analysis
- Implement AudioAnalyzer (FFmpeg audio extraction + peak detection)
- Implement ChatAnalyzer (Pusher WebSocket for Kick chat)
- Note: Chat uses Pusher with app key `eb1d5f283081a78b932c` (may change)

**Week 5-6:** Clip Generation
- Implement EventCorrelator (combine audio + chat signals)
- Implement ClipGenerator (FFmpeg concatenation)

See `docs/NEXT-STEPS.md` for detailed weekly breakdown.

## Common Issues

1. **FFmpeg not found** - Update path in `hls-fetcher.ts` or set `ffmpegPath` in config
2. **Kick API 404** - Verify channel name is correct
3. **Kick API 403/429** - Rate limited. Wait and reduce polling frequency.
4. **Stream not detected** - Check channel is actually live on kick.com
5. **Segments not captured** - Verify FFmpeg can access HLS URL (test manually)

## Documentation

All strategic and technical documentation in `docs/`:
- `EXECUTIVE-SUMMARY.md` - Project overview
- `QUICK-START-KICK.md` - Getting started guide
- `07-KICK-IMPLEMENTATION.md` - Kick-specific technical details
- `04-ROADMAP.md` - Complete 4-phase roadmap
- `06-MVP-SCOPE.md` - Detailed MVP feature scope

## Development Philosophy

- **MVP-focused:** Only implement features in scope (see MVP-SCOPE.md)
- **Event-driven:** Use EventEmitter pattern throughout
- **Type-safe:** Leverage TypeScript strictly
- **Fail gracefully:** Extensive error handling and logging
- **Simple first:** Avoid premature optimization or ML complexity
