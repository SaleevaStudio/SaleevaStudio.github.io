PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS settings (id INTEGER PRIMARY KEY CHECK(id=1), data TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS wedding_tables (id TEXT PRIMARY KEY, name TEXT NOT NULL UNIQUE COLLATE NOCASE, capacity INTEGER NOT NULL CHECK(capacity BETWEEN 1 AND 50), created_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS guests (id TEXT PRIMARY KEY, name TEXT NOT NULL, group_name TEXT NOT NULL DEFAULT '', code_hash TEXT NOT NULL UNIQUE, code_enc TEXT NOT NULL, table_id TEXT REFERENCES wedding_tables(id) ON DELETE SET NULL, status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','yes','no')), note TEXT NOT NULL DEFAULT '', responded_at INTEGER, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS guests_table ON guests(table_id);
CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY, kind TEXT NOT NULL CHECK(kind IN ('guest','admin')), guest_id TEXT REFERENCES guests(id) ON DELETE CASCADE, expires_at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS sessions_expiry ON sessions(expires_at);
CREATE TABLE IF NOT EXISTS login_attempts (key TEXT PRIMARY KEY, window_start INTEGER NOT NULL, attempts INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS wedding_music (id INTEGER PRIMARY KEY CHECK(id=1), name TEXT NOT NULL, mime TEXT NOT NULL, size INTEGER NOT NULL, updated_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS music_chunks (part INTEGER PRIMARY KEY, audio TEXT NOT NULL);

CREATE TABLE IF NOT EXISTS arrivals(guest TEXT PRIMARY KEY,stamp INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS door(id INTEGER PRIMARY KEY,hash TEXT,expiry INTEGER);
CREATE TABLE IF NOT EXISTS pending_import(name TEXT PRIMARY KEY,grp TEXT);

-- Reserved seats whose names can be supplied by the recipient of the family invitation.
CREATE TABLE IF NOT EXISTS guest_slots (guest_id TEXT PRIMARY KEY REFERENCES guests(id) ON DELETE CASCADE, label TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS guests_group ON guests(group_name);
CREATE TABLE IF NOT EXISTS seating (table_id TEXT PRIMARY KEY REFERENCES wedding_tables(id) ON DELETE CASCADE, layout TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS russian_guests (guest_id TEXT PRIMARY KEY REFERENCES guests(id) ON DELETE CASCADE);
CREATE TABLE IF NOT EXISTS wedding_gallery (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 position INTEGER NOT NULL,
 photo BLOB NOT NULL
);
CREATE TABLE IF NOT EXISTS wedding_pictures (slot TEXT PRIMARY KEY, photo BLOB NOT NULL);
