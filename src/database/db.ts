import { Database } from "bun:sqlite";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import type { UserTimerData } from "../utils/types";

export interface ReminderRecord {
  id: number;
  due_at: number;
  task: string;
  user_id: string;
  created_at: number;
}

export interface ImagenRecord {
  id: string;
  prompt: string;
  user_id: string;
  image_url: string;
  created_at: number;
}

interface RawTimerRow {
  user_id: string;
  name: string;
  current_cycle: number;
  cycle_json: string;
  timestamps_json: string;
  next_at: number;
}

const dbPath = Bun.env.DB_PATH || "./data/razubot.sqlite";
if (dbPath !== ":memory:") {
  mkdirSync(dirname(dbPath), { recursive: true });
}

export const db = new Database(dbPath, { create: true });

// Keep SQLite memory bounded for constrained environments
db.run("PRAGMA journal_mode = WAL;");
db.run("PRAGMA synchronous = NORMAL;");
db.run("PRAGMA temp_store = MEMORY;");
db.run("PRAGMA cache_size = -2000;");
db.run("PRAGMA mmap_size = 0;");
db.run("PRAGMA busy_timeout = 5000;");
db.run("PRAGMA foreign_keys = ON;");

db.run(`
  CREATE TABLE IF NOT EXISTS reminders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    due_at INTEGER NOT NULL,
    task TEXT NOT NULL,
    user_id TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_reminders_due_at ON reminders(due_at);
  CREATE INDEX IF NOT EXISTS idx_reminders_user ON reminders(user_id);

  CREATE TABLE IF NOT EXISTS user_timers (
    user_id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    current_cycle INTEGER NOT NULL,
    cycle_json TEXT NOT NULL,
    timestamps_json TEXT NOT NULL,
    next_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_timers_next_at ON user_timers(next_at);

  CREATE TABLE IF NOT EXISTS guilds (
    guild_id TEXT PRIMARY KEY,
    prefix TEXT NOT NULL DEFAULT '.',
    welcome_channel TEXT,
    log_channel TEXT,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS users (
    user_id TEXT PRIMARY KEY,
    username TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS imagens (
    id TEXT PRIMARY KEY,
    prompt TEXT NOT NULL,
    user_id TEXT NOT NULL,
    image_url TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS bot_meta (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
`);

const stmtInsertReminder = db.query<
  { id: number },
  [number, string, string, number]
>(
  "INSERT INTO reminders (due_at, task, user_id, created_at) VALUES (?, ?, ?, ?) RETURNING id",
);
const stmtFindRemindersByUser = db.query<ReminderRecord, [string]>(
  "SELECT id, due_at, task, user_id, created_at FROM reminders WHERE user_id = ? ORDER BY due_at ASC",
);
const stmtFindDueReminders = db.query<ReminderRecord, [number]>(
  "SELECT id, due_at, task, user_id, created_at FROM reminders WHERE due_at <= ? ORDER BY due_at ASC",
);
const stmtNextReminderAt = db.query<{ next_at: number | null }, []>(
  "SELECT MIN(due_at) AS next_at FROM reminders",
);
const stmtDeleteReminderById = db.query<void, [number]>(
  "DELETE FROM reminders WHERE id = ?",
);
const stmtDeleteAllReminders = db.query<void, []>("DELETE FROM reminders");

export const ReminderRepo = {
  create(userId: string, task: string, dueAt: number): ReminderRecord {
    const createdAt = Date.now();
    const row = stmtInsertReminder.get(dueAt, task, userId, createdAt);
    return {
      id: row?.id ?? 0,
      due_at: dueAt,
      task,
      user_id: userId,
      created_at: createdAt,
    };
  },
  findByUser(userId: string): ReminderRecord[] {
    return stmtFindRemindersByUser.all(userId);
  },
  findDue(now: number): ReminderRecord[] {
    return stmtFindDueReminders.all(now);
  },
  getNextDueAt(): number | null {
    return stmtNextReminderAt.get()?.next_at ?? null;
  },
  deleteById(id: number): void {
    stmtDeleteReminderById.run(id);
  },
  deleteAll(): void {
    stmtDeleteAllReminders.run();
  },
};

const stmtUpsertTimer = db.query<
  void,
  [string, string, number, string, string, number]
>(
  `INSERT INTO user_timers (user_id, name, current_cycle, cycle_json, timestamps_json, next_at)
   VALUES (?, ?, ?, ?, ?, ?)
   ON CONFLICT(user_id) DO UPDATE SET
     name = excluded.name,
     current_cycle = excluded.current_cycle,
     cycle_json = excluded.cycle_json,
     timestamps_json = excluded.timestamps_json,
     next_at = excluded.next_at`,
);
const stmtFindTimerByUser = db.query<RawTimerRow, [string]>(
  "SELECT user_id, name, current_cycle, cycle_json, timestamps_json, next_at FROM user_timers WHERE user_id = ?",
);
const stmtFindDueTimers = db.query<RawTimerRow, [number]>(
  "SELECT user_id, name, current_cycle, cycle_json, timestamps_json, next_at FROM user_timers WHERE next_at <= ? ORDER BY next_at ASC",
);
const stmtNextTimerAt = db.query<{ next_at: number | null }, []>(
  "SELECT MIN(next_at) AS next_at FROM user_timers",
);
const stmtAdvanceTimer = db.query<void, [number, number, string]>(
  "UPDATE user_timers SET current_cycle = ?, next_at = ? WHERE user_id = ?",
);
const stmtDeleteTimerByUser = db.query<void, [string]>(
  "DELETE FROM user_timers WHERE user_id = ?",
);

function mapTimerRow(row: RawTimerRow): UserTimerData {
  return {
    user: row.user_id,
    name: row.name,
    currentCycle: row.current_cycle,
    cycle: JSON.parse(row.cycle_json) as number[],
    seconds: JSON.parse(row.timestamps_json) as number[],
  };
}

export const TimerRepo = {
  upsert(timer: UserTimerData): void {
    const nextAt = timer.seconds[timer.currentCycle] ?? Date.now();
    stmtUpsertTimer.run(
      timer.user,
      timer.name,
      timer.currentCycle,
      JSON.stringify(timer.cycle),
      JSON.stringify(timer.seconds),
      nextAt,
    );
  },
  findByUser(userId: string): UserTimerData | null {
    const row = stmtFindTimerByUser.get(userId);
    return row ? mapTimerRow(row) : null;
  },
  findDue(now: number): UserTimerData[] {
    return stmtFindDueTimers.all(now).map(mapTimerRow);
  },
  getNextDueAt(): number | null {
    return stmtNextTimerAt.get()?.next_at ?? null;
  },
  advanceCycle(userId: string, nextCycle: number, nextAt: number): void {
    stmtAdvanceTimer.run(nextCycle, nextAt, userId);
  },
  deleteByUser(userId: string): void {
    stmtDeleteTimerByUser.run(userId);
  },
};

const stmtFindImagenById = db.query<ImagenRecord, [string]>(
  "SELECT id, prompt, user_id, image_url, created_at FROM imagens WHERE id = ?",
);
const stmtInsertImagen = db.query<
  void,
  [string, string, string, string, number]
>(
  "INSERT INTO imagens (id, prompt, user_id, image_url, created_at) VALUES (?, ?, ?, ?, ?)",
);

export const ImagenRepo = {
  findById(id: string): ImagenRecord | null {
    return stmtFindImagenById.get(id) ?? null;
  },
  create(record: ImagenRecord): void {
    stmtInsertImagen.run(
      record.id,
      record.prompt,
      record.user_id,
      record.image_url,
      record.created_at,
    );
  },
};

const stmtGetMeta = db.query<{ value: string }, [string]>(
  "SELECT value FROM bot_meta WHERE key = ?",
);
const stmtSetMeta = db.query<void, [string, string]>(
  "INSERT INTO bot_meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
);

export const MetaRepo = {
  get(key: string): string | null {
    return stmtGetMeta.get(key)?.value ?? null;
  },
  set(key: string, value: string): void {
    stmtSetMeta.run(key, value);
  },
};

export function closeDatabase(): void {
  try {
    db.run("PRAGMA wal_checkpoint(TRUNCATE);");
    db.close();
  } catch {
    // Database already closed
  }
}
