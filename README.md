<h1 align="center">🤖 RazuBot v2 — Ultra-Lightweight Bun Daemon ⚡</h1>

<p align="center">
  <img src="https://img.shields.io/badge/Runtime-Bun%201.4.5+-f9f1e1?style=for-the-badge&logo=bun&logoColor=000" alt="Bun"/>
  <img src="https://img.shields.io/badge/discord.js-v14.28-blueviolet?style=for-the-badge&logo=discord" alt="discord.js"/>
  <img src="https://img.shields.io/badge/Storage-bun%3Asqlite-0f80cc?style=for-the-badge&logo=sqlite" alt="bun:sqlite"/>
  <img src="https://img.shields.io/badge/AI-%40google%2Fgenai-yellow?style=for-the-badge&logo=google" alt="@google/genai"/>
  <img src="https://img.shields.io/badge/By-Erzy.sh-orange?style=for-the-badge" alt="Erzy.sh"/>
</p>

Ultra-lightweight Discord bot daemon engineered by **[Erzy.sh (Rilaptra)](https://github.com/Rilaptra)** to run smoothly on constrained hardware (3GB–8GB RAM, low-end VPS, or mobile Termux) using **only 2 runtime dependencies** (`discord.js` and `@google/genai`) and native **Bun v1.4.5+** APIs.

## Highlights

- **2 Runtime Dependencies Only:** Removed `express`, `mongoose`, `axios`, `chalk`, `dotenv`, `discord-rpc`, `fs`, and `path`.
- **Native `bun:sqlite` (WAL + 2MB Cache Cap):** Zero external MongoDB connection overhead; instant queries for reminders, Pomodoro/Ultradian timers, and command sync metadata.
- **Single-Timer Daemon Scheduler:** Replaces unbounded per-reminder/per-cycle `setTimeout` chains with an O(1) memory scheduler that handles >24.8-day delays and clean cancellations.
- **Native `Bun.serve()` HTTP API:** Zero-Express REST API with `/health` memory telemetry, optional `API_SECRET` bearer protection, and `Bun.color()` color parsing.
- **OS Memory Pressure Hook & Aggressive Discord Cache Limits:** Reacts to Bun's `memoryPressure` event, bounds Discord caches, and sweeps stale entries automatically.
- **Zero-Process System Stats:** Cross-platform `node:os` CPU/RAM/uptime metrics (no blocking PowerShell `execSync` calls) with channel-name diff caching to prevent Discord rate limits.
- **Latest Gemini SDK (`@google/genai`):** Unified service supporting text, multimodal vision, image generation/editing, and fast language detection/translation.

## Getting Started

1. **Install dependencies (Bun v1.4.5+):**

   ```bash
   bun install
   ```

2. **Create `.env`** (loaded automatically by Bun):

   ```env
   DISCORD_TOKEN=your_bot_token
   CLIENT_ID=your_client_id
   GUILD_ID=your_guild_id
   GEMINI_API_KEY=your_gemini_api_key
   API_PORT=3000
   API_SECRET=optional_bearer_secret
   DB_PATH=./data/razubot.sqlite
   # Optional overrides:
   # BOT_PREFIX=.
   # GEMINI_MODEL=gemini-3.8-flash
   # GEMINI_FAST_MODEL=gemini-3.5-flash-lite
   # GEMINI_IMAGE_MODEL=gemini-3.1-flash-image
   # RPC_CLIENT_ID=your_desktop_rpc_client_id
   # ENABLE_STATS=true
   # REGISTER_GLOBAL=true
   ```

3. **Run in ultra-low-RAM daemon mode (`--smol`):**

   ```bash
   bun run start
   ```

4. **Type-check & format natively:**

   ```bash
   bun run check
   bun run fmt:check
   ```

## Developer

Created by **Erzy.sh** (**[Rilaptra](https://github.com/Rilaptra)**)
