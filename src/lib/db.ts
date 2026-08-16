import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import Database from "better-sqlite3";

const DB_PATH =
  process.env.CANDLE_DB_PATH ?? path.join(process.cwd(), "data", "candle.db");

let instance: Database.Database | null = null;

function migrate(db: Database.Database) {
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id            INTEGER PRIMARY KEY,
      name          TEXT NOT NULL,
      emoji         TEXT NOT NULL DEFAULT '🕯️',
      passcode_hash TEXT NOT NULL,
      created_at    TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS settings (
      id           INTEGER PRIMARY KEY CHECK (id = 1),
      couple_name  TEXT NOT NULL DEFAULT 'Us',
      anniversary  TEXT,
      timezone     TEXT NOT NULL DEFAULT 'UTC',
      secret       TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS answers (
      id         INTEGER PRIMARY KEY,
      user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      day        TEXT NOT NULL,
      question   TEXT NOT NULL,
      body       TEXT NOT NULL,
      created_at TEXT NOT NULL,
      UNIQUE (user_id, day)
    );

    CREATE TABLE IF NOT EXISTS notes (
      id         INTEGER PRIMARY KEY,
      author_id  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      body       TEXT NOT NULL,
      created_at TEXT NOT NULL,
      read_at    TEXT
    );

    CREATE TABLE IF NOT EXISTS photos (
      id         INTEGER PRIMARY KEY,
      note_id    INTEGER NOT NULL REFERENCES notes(id) ON DELETE CASCADE,
      file       TEXT NOT NULL,
      mime       TEXT NOT NULL,
      bytes      INTEGER NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS moods (
      id         INTEGER PRIMARY KEY,
      user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      day        TEXT NOT NULL,
      mood       TEXT NOT NULL,
      note       TEXT,
      created_at TEXT NOT NULL,
      UNIQUE (user_id, day)
    );

    CREATE TABLE IF NOT EXISTS todos (
      id         INTEGER PRIMARY KEY,
      list       TEXT NOT NULL DEFAULT 'home',
      title      TEXT NOT NULL,
      done_at    TEXT,
      created_by INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      done_by    INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS date_ideas (
      id         INTEGER PRIMARY KEY,
      title      TEXT NOT NULL,
      notes      TEXT,
      category   TEXT NOT NULL DEFAULT 'anytime',
      created_by INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      done_at    TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS memories (
      id         INTEGER PRIMARY KEY,
      title      TEXT NOT NULL,
      day        TEXT NOT NULL,
      body       TEXT,
      emoji      TEXT NOT NULL DEFAULT '💫',
      created_by INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS habits (
      id          INTEGER PRIMARY KEY,
      user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name        TEXT NOT NULL,
      emoji       TEXT NOT NULL DEFAULT '🎯',
      -- Percentages count from this day, so a habit started mid-month isn't
      -- punished for the days before it existed.
      start_day   TEXT NOT NULL,
      created_at  TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS habit_ticks (
      id         INTEGER PRIMARY KEY,
      habit_id   INTEGER NOT NULL REFERENCES habits(id) ON DELETE CASCADE,
      day        TEXT NOT NULL,
      created_at TEXT NOT NULL,
      UNIQUE (habit_id, day)
    );

    CREATE TABLE IF NOT EXISTS countdowns (
      id         INTEGER PRIMARY KEY,
      title      TEXT NOT NULL,
      day        TEXT NOT NULL,
      emoji      TEXT NOT NULL DEFAULT '✨',
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_answers_day  ON answers (day);
    CREATE INDEX IF NOT EXISTS idx_notes_time   ON notes (created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_moods_day    ON moods (day);
    CREATE INDEX IF NOT EXISTS idx_memories_day ON memories (day DESC);
    CREATE INDEX IF NOT EXISTS idx_habit_ticks  ON habit_ticks (habit_id, day);
    CREATE INDEX IF NOT EXISTS idx_photos_note  ON photos (note_id);
  `);
}

export function db(): Database.Database {
  if (instance) return instance;

  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  instance = new Database(DB_PATH);
  migrate(instance);
  return instance;
}

/**
 * The signing key for session cookies. Generated on first use and kept in the
 * database so a personal deployment needs no configuration; set SESSION_SECRET
 * to override (rotating it signs everyone out).
 */
export function appSecret(): string {
  if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET;

  const row = db().prepare("SELECT secret FROM settings WHERE id = 1").get() as
    | { secret: string }
    | undefined;
  if (row?.secret) return row.secret;

  // Setup has not run yet; no session can be valid, but we still need a key.
  return crypto.randomBytes(32).toString("hex");
}
