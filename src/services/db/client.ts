import * as SQLite from 'expo-sqlite';
import { MIGRATIONS } from './migrations/001_initial';

const DB_NAME = 'estudos_da_marinha.db';

let databasePromise: Promise<SQLite.SQLiteDatabase> | null = null;

export function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!databasePromise) {
    databasePromise = openAndMigrate();
  }
  return databasePromise;
}

export async function resolveDb(
  db?: SQLite.SQLiteDatabase,
): Promise<SQLite.SQLiteDatabase> {
  return db ?? getDatabase();
}

async function openAndMigrate(): Promise<SQLite.SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync(DB_NAME);
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  await db.execAsync(
    'CREATE TABLE IF NOT EXISTS schema_migrations (version INTEGER PRIMARY KEY, applied_at TEXT NOT NULL);',
  );

  const applied = await db.getAllAsync<{ version: number }>(
    'SELECT version FROM schema_migrations ORDER BY version;',
  );
  const appliedVersions = new Set(applied.map((row) => row.version));

  for (const migration of MIGRATIONS) {
    if (appliedVersions.has(migration.version)) continue;
    await db.execAsync(migration.sql);
    await db.runAsync('INSERT INTO schema_migrations (version, applied_at) VALUES (?, ?);', [
      migration.version,
      new Date().toISOString(),
    ]);
  }

  return db;
}
