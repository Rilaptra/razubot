### Highlights

- **Ultra-Lightweight Bun Daemon:** Rebuilt to run smoothly on constrained hardware (3GB–8GB RAM, low-end VPS, or Termux) using only `discord.js` and `@google/genai`.
- **Native `bun:sqlite` Storage:** Eliminated MongoDB overhead with WAL-enabled SQLite persistence for reminders, timers, and metadata.
- **Bun.serve() HTTP API:** Zero-Express REST server with memory telemetry and bearer authentication.
- **O(1) Single-Timer Scheduler:** Robust reminder and timer management without unbounded `setTimeout` chains.
- **Latest Gemini SDK:** Upgraded AI services supporting text, vision, and image generation.

### ⚠️ Upgrading & Breaking Changes

- **MAJOR Version Bump (3.0.0):** MongoDB databases and Mongoose models are no longer supported. Ensure migration to SQLite (`DB_PATH=./data/razubot.sqlite`) and update your `.env` configuration for Bun compatibility.
