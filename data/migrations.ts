import type { Database } from './database';

export interface Migration {
  /** Strictly increasing from 1. Stored in SQLite's `user_version`. */
  version: number;
  sql: string;
}

/**
 * Forward-only: never edit or remove a released migration, append a new one.
 * Every table carries `user_id`.
 */
export const MIGRATIONS: readonly Migration[] = [
  {
    version: 1,
    sql: `
      CREATE TABLE items (
        id TEXT PRIMARY KEY NOT NULL,
        user_id TEXT NOT NULL,
        name TEXT NOT NULL,
        category TEXT NOT NULL
          CHECK (category IN ('top','bottom','dress','outerwear','shoes','accessory')),
        color TEXT NOT NULL,
        seasons TEXT NOT NULL DEFAULT '[]',
        tags TEXT NOT NULL DEFAULT '[]',
        weather_tags TEXT NOT NULL DEFAULT '[]',
        brand TEXT,
        size TEXT,
        formality TEXT CHECK (formality IN ('workout','casual','smart_casual','formal')),
        status TEXT NOT NULL DEFAULT 'active'
          CHECK (status IN ('active','in_laundry','damaged','retired')),
        notes TEXT,
        photo_path TEXT,
        thumbnail_path TEXT,
        last_worn_on TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE INDEX idx_items_user_status ON items (user_id, status);

      CREATE TABLE outfits (
        id TEXT PRIMARY KEY NOT NULL,
        user_id TEXT NOT NULL,
        occasion TEXT,
        is_favorite INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      );

      CREATE TABLE outfit_items (
        id TEXT PRIMARY KEY NOT NULL,
        user_id TEXT NOT NULL,
        outfit_id TEXT NOT NULL REFERENCES outfits (id) ON DELETE CASCADE,
        item_id TEXT REFERENCES items (id) ON DELETE SET NULL,
        position INTEGER NOT NULL,
        item_name TEXT NOT NULL,
        item_category TEXT NOT NULL,
        item_color TEXT NOT NULL
      );
      CREATE INDEX idx_outfit_items_outfit ON outfit_items (outfit_id);

      CREATE TABLE ratings (
        id TEXT PRIMARY KEY NOT NULL,
        user_id TEXT NOT NULL,
        outfit_id TEXT REFERENCES outfits (id) ON DELETE SET NULL,
        value TEXT NOT NULL CHECK (value IN ('liked','disliked','worn')),
        item_ids TEXT NOT NULL,
        context TEXT NOT NULL,
        rated_on TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
      CREATE INDEX idx_ratings_user_date ON ratings (user_id, rated_on);

      CREATE TABLE settings (
        user_id TEXT NOT NULL,
        key TEXT NOT NULL,
        value TEXT NOT NULL,
        PRIMARY KEY (user_id, key)
      );

      CREATE TABLE weather_cache (
        id TEXT PRIMARY KEY NOT NULL,
        user_id TEXT NOT NULL,
        location_key TEXT NOT NULL,
        payload TEXT NOT NULL,
        fetched_at TEXT NOT NULL,
        UNIQUE (user_id, location_key)
      );

      CREATE TABLE ai_usage (
        user_id TEXT NOT NULL,
        day TEXT NOT NULL,
        calls INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (user_id, day)
      );
    `,
  },
];

export const LATEST_VERSION = MIGRATIONS[MIGRATIONS.length - 1].version;

function assertValid(migrations: readonly Migration[]): void {
  migrations.forEach((migration, index) => {
    if (migration.version !== index + 1) {
      throw new Error(
        `Migration versions must be 1, 2, 3... in order; found ${migration.version} at position ${index + 1}`,
      );
    }
  });
}

/** Applies every migration newer than the database's version. Returns the resulting version. */
export async function migrate(
  db: Database,
  migrations: readonly Migration[] = MIGRATIONS,
): Promise<number> {
  assertValid(migrations);
  const latest = migrations.length;
  const row = await db.first<{ user_version: number }>('PRAGMA user_version');
  const current = row?.user_version ?? 0;

  if (current > latest) {
    throw new Error(
      `Database is at version ${current} but this app only knows up to ${latest}. Migrations are forward-only.`,
    );
  }

  for (const migration of migrations.filter((m) => m.version > current)) {
    await db.transaction(async () => {
      await db.exec(migration.sql);
      await db.exec(`PRAGMA user_version = ${migration.version}`);
    });
  }
  return latest;
}
