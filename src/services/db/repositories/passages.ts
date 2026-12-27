import type * as SQLite from 'expo-sqlite';
import type { ExamYear, Level, Passage } from '@/shared/types/domain';
import { resolveDb } from '../client';

interface PassageRow {
  id: string;
  exam_id: string;
  year: ExamYear;
  level: Level;
  body_text: string;
}

function mapRow(row: PassageRow): Passage {
  return {
    id: row.id,
    examId: row.exam_id,
    year: row.year,
    level: row.level,
    bodyText: row.body_text,
  };
}

export async function insertPassage(passage: Passage, db?: SQLite.SQLiteDatabase): Promise<void> {
  const conn = await resolveDb(db);
  await conn.runAsync(
    `INSERT INTO passages (id, exam_id, year, level, body_text) VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET body_text = excluded.body_text;`,
    [passage.id, passage.examId, passage.year, passage.level, passage.bodyText],
  );
}

export async function getPassageById(id: string): Promise<Passage | null> {
  const conn = await resolveDb();
  const row = await conn.getFirstAsync<PassageRow>('SELECT * FROM passages WHERE id = ?;', [id]);
  return row ? mapRow(row) : null;
}

export async function listPassagesByExam(examId: string): Promise<Passage[]> {
  const conn = await resolveDb();
  const rows = await conn.getAllAsync<PassageRow>(
    'SELECT * FROM passages WHERE exam_id = ? ORDER BY id;',
    [examId],
  );
  return rows.map(mapRow);
}
