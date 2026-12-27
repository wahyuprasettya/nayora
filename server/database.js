import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";

const coverColumns = {
  "cover_url": "TEXT NOT NULL DEFAULT ''",
  "cover_alt": "TEXT NOT NULL DEFAULT ''",
  "cover_credit": "TEXT NOT NULL DEFAULT ''",
  "cover_source": "TEXT NOT NULL DEFAULT ''"
};

export function openDatabase(file = "data/blog.sqlite") {
  mkdirSync(dirname(file), { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(file);
  db.exec(`
    PRAGMA busy_timeout = 5000;
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS posts (
      id INTEGER PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      excerpt TEXT NOT NULL,
      body TEXT NOT NULL,
      published INTEGER NOT NULL CHECK (published IN (0, 1)),
      published_at TEXT
    );
    CREATE INDEX IF NOT EXISTS posts_public ON posts (published, published_at DESC, id DESC);
    CREATE TABLE IF NOT EXISTS site_content (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      revision INTEGER NOT NULL,
      data TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS site_images (
      id TEXT PRIMARY KEY,
      media_type TEXT NOT NULL,
      body BLOB NOT NULL
    );
    INSERT OR IGNORE INTO site_content (id, revision, data) VALUES (1, 0, '{"text":{"id":{},"en":{}},"settings":{}}');
  `);
  db.exec("BEGIN IMMEDIATE");
  try {
    const existing = new Set(db.prepare("PRAGMA table_info(posts)").all().map(({ name }) => name));
    for (const [name, definition] of Object.entries(coverColumns)) {
      if (!existing.has(name)) db.exec(`ALTER TABLE posts ADD COLUMN ${name} ${definition}`);
    }
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    db.close();
    throw error;
  }
  return db;
}
