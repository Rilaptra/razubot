# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [3.0.0] - 2026-12-13

### 🔧 Changed

- Initialize GitHub Actions workflows for CI, pull request checks, binary building, and automated releases.
- Add Dependabot configuration for dependency updates.
- Configure project metadata with `ship.config.json`, `bunfig.toml`, and `.gitattributes`.

## [3.0.0] - 2026-12-13

### 💥 Breaking Changes

- **Runtime & Dependencies:** Migrated fully to Bun v1.4.5+ native APIs, trimming down to only 2 runtime dependencies (`discord.js` and `@google/genai`). Removed legacy packages including `express`, `mongoose`, `axios`, `chalk`, `dotenv`, and `discord-rpc`.
- **Database Engine:** Replaced MongoDB and Mongoose models (`Guild`, `Imagen`, `Reminder`, `User`, `UserTimerData`) with native `bun:sqlite` storage (`db.ts`) featuring WAL mode and a 2MB cache cap.
- **API Server & Endpoints:** Replaced Express.js with `Bun.serve()` lightweight HTTP API supporting `/health` memory telemetry and optional `API_SECRET` bearer token protection.
- **Modules & Exports:** Removed legacy database model schemas, old MongoDB connection initializers, and outdated utility functions (`GeminiAI`, `getMedia`, `generateEditImage`).

### ✨ Added

- **Scheduler Service (`src/services/scheduler.ts`):** Single-timer O(1) daemon scheduler handling long-duration reminders and timers exceeding 24.8 days with precise cleanup.
- **Gemini Service (`src/services/gemini.ts`):** Upgraded integration with `@google/genai` supporting multimodal vision, image generation/editing, and fast language detection.
- **API & RPC Enhancements:** Added robust channel endpoints (`handleGetChannel`, `handlePostChannel`), database HTTP handlers, and `startRpc` initialization.
- **Utility Functions:** Introduced new helpers including `ansi`, `parseDurationMs`, `resolveGuildMember`, `sendAdminLog`, `buildEmbed`, and `EmojiData`.

### 🔧 Changed

- **System Telemetry:** Replaced blocking PowerShell `execSync` stats with cross-platform `node:os` metrics and channel-name diff caching to avoid Discord rate limits.
- **Memory Management:** Added an OS memory pressure hook and aggressive Discord cache limits to run efficiently in ultra-low-RAM daemon mode (`--smol`).
- **Documentation:** Streamlined `README.md` to reflect Bun-first configuration, SQLite storage setup, and lightweight architecture.
