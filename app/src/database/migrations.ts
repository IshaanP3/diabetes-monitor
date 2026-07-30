import type { SQLiteDatabase } from 'expo-sqlite';

const MIGRATIONS = [
  `
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version INTEGER PRIMARY KEY NOT NULL,
      applied_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS records (
      id TEXT PRIMARY KEY NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('glucose', 'weight', 'insulin', 'meal')),
      event_at INTEGER NOT NULL,
      timezone TEXT NOT NULL,
      timezone_offset_minutes INTEGER NOT NULL,
      created_at INTEGER NOT NULL,
      modified_at INTEGER NOT NULL,
      notes TEXT,
      source TEXT NOT NULL CHECK(source = 'manual')
    );

    CREATE TABLE IF NOT EXISTS glucose_readings (
      record_id TEXT PRIMARY KEY NOT NULL REFERENCES records(id) ON DELETE CASCADE,
      value REAL NOT NULL,
      unit TEXT NOT NULL CHECK(unit IN ('mg/dL', 'mmol/L')),
      context TEXT
    );

    CREATE TABLE IF NOT EXISTS weight_readings (
      record_id TEXT PRIMARY KEY NOT NULL REFERENCES records(id) ON DELETE CASCADE,
      value REAL NOT NULL,
      unit TEXT NOT NULL CHECK(unit IN ('kg', 'lb'))
    );

    CREATE TABLE IF NOT EXISTS insulin_doses (
      record_id TEXT PRIMARY KEY NOT NULL REFERENCES records(id) ON DELETE CASCADE,
      insulin_name TEXT NOT NULL,
      dose_units REAL NOT NULL,
      category TEXT,
      related_meal_id TEXT
    );

    CREATE TABLE IF NOT EXISTS insulin_names (
      name TEXT PRIMARY KEY NOT NULL,
      last_used_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS meal_entries (
      record_id TEXT PRIMARY KEY NOT NULL REFERENCES records(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      confirmed_weight_grams REAL,
      meal_photo_uri TEXT,
      scale_photo_uri TEXT,
      retain_photos INTEGER NOT NULL DEFAULT 0,
      carbohydrates_grams REAL NOT NULL,
      sugar_grams REAL NOT NULL,
      confidence TEXT NOT NULL,
      provider TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS meal_components (
      id TEXT PRIMARY KEY NOT NULL,
      meal_id TEXT NOT NULL REFERENCES records(id) ON DELETE CASCADE,
      food_name TEXT NOT NULL,
      weight_grams REAL NOT NULL,
      carbohydrates_grams REAL NOT NULL,
      sugar_grams REAL NOT NULL,
      confidence TEXT NOT NULL,
      source TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS user_preferences (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS records_event_at_idx ON records(event_at DESC);
    CREATE INDEX IF NOT EXISTS records_type_event_idx ON records(type, event_at DESC);
  `,
  `
    ALTER TABLE meal_entries ADD COLUMN source_name TEXT;
    ALTER TABLE meal_entries ADD COLUMN source_url TEXT;
  `,
  `
    ALTER TABLE records ADD COLUMN evidence_photo_uri TEXT;
    UPDATE records SET source = 'manual';
    UPDATE records
    SET evidence_photo_uri = (
      SELECT meal_photo_uri
      FROM meal_entries
      WHERE meal_entries.record_id = records.id
    )
    WHERE type = 'meal' AND evidence_photo_uri IS NULL;
  `,
];

export async function migrateDatabase(db: SQLiteDatabase): Promise<void> {
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version INTEGER PRIMARY KEY NOT NULL,
      applied_at INTEGER NOT NULL
    );
  `);

  const row = await db.getFirstAsync<{ version: number }>(
    'SELECT MAX(version) AS version FROM schema_migrations',
  );
  const currentVersion = row?.version ?? 0;

  for (let index = currentVersion; index < MIGRATIONS.length; index += 1) {
    await db.withExclusiveTransactionAsync(async (transaction) => {
      await transaction.execAsync(MIGRATIONS[index]);
      await transaction.runAsync(
        'INSERT INTO schema_migrations (version, applied_at) VALUES (?, ?)',
        index + 1,
        Date.now(),
      );
    });
  }
}
