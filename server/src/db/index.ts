import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

const DB_PATH = process.env.DB_PATH || path.join(__dirname, '../../data/videobox.db');

// Ensure data directory exists
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

const db = new Database(DB_PATH);

// Enable WAL mode for better concurrent read performance and crash safety
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS playlists (
    id        INTEGER PRIMARY KEY AUTOINCREMENT,
    name      TEXT NOT NULL,
    items     TEXT NOT NULL DEFAULT '[]',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS cards (
    uid         TEXT PRIMARY KEY,
    name        TEXT NOT NULL,
    playlist_id INTEGER REFERENCES playlists(id) ON DELETE SET NULL,
    created_at  DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS playback_state (
    card_uid         TEXT PRIMARY KEY REFERENCES cards(uid) ON DELETE CASCADE,
    item_index       INTEGER NOT NULL DEFAULT 0,
    position_seconds REAL    NOT NULL DEFAULT 0,
    last_watched     DATETIME DEFAULT CURRENT_TIMESTAMP,
    completed        INTEGER NOT NULL DEFAULT 0
  );
`);

export default db;
