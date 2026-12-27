import type * as SQLite from 'expo-sqlite';
import type { ImportBatch, ImportStatus } from '@/shared/types/domain';
import { resolveDb } from '../client';

interface BatchRow {
  id: string;
  filename: string;
  checksum: string;
  imported_at: string;
  exams_count: number;
  questions_count: number;
  status: ImportStatus;
  errors_json: string | null;
}

function mapRow(row: BatchRow): ImportBatch {
  return {
    id: row.id,
    filename: row.filename,
    checksum: row.checksum,
    importedAt: row.imported_at,
    examsCount: row.exams_count,
    questionsCount: row.questions_count,
    status: row.status,
    errorsJson: row.errors_json,
  };
}

export async function insertImportBatch(
  batch: ImportBatch,
  db?: SQLite.SQLiteDatabase,
): Promise<void> {
  const conn = await resolveDb(db);
  await conn.runAsync(
    `INSERT INTO import_batches (id, filename, checksum, imported_at, exams_count, questions_count, status, errors_json)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?);`,
    [
      batch.id,
      batch.filename,
      batch.checksum,
      batch.importedAt,
      batch.examsCount,
      batch.questionsCount,
      batch.status,
      batch.errorsJson ?? null,
    ],
  );
}

export async function findImportBatchByChecksum(checksum: string): Promise<ImportBatch | null> {
  const conn = await resolveDb();
  const row = await conn.getFirstAsync<BatchRow>(
    'SELECT * FROM import_batches WHERE checksum = ?;',
    [checksum],
  );
  return row ? mapRow(row) : null;
}

export async function listImportBatches(): Promise<ImportBatch[]> {
  const conn = await resolveDb();
  const rows = await conn.getAllAsync<BatchRow>(
    'SELECT * FROM import_batches ORDER BY imported_at DESC LIMIT 20;',
  );
  return rows.map(mapRow);
}
