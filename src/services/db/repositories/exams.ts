import type * as SQLite from 'expo-sqlite';
import type { Exam, ExamFilterLevel, ExamYear, Level } from '@/shared/types/domain';
import { resolveDb } from '../client';
import { bool, flag } from '../helpers';

interface ExamRow {
  id: string;
  year: ExamYear;
  level: Level;
  title: string;
  edition: string;
  source_url: string;
  pdf_url: string | null;
  verified: number;
  checksum: string | null;
  downloaded_at: string | null;
  created_at: string;
}

function mapRow(row: ExamRow): Exam {
  return {
    id: row.id,
    year: row.year,
    level: row.level,
    title: row.title,
    edition: row.edition,
    sourceUrl: row.source_url,
    pdfUrl: row.pdf_url,
    verified: bool(row.verified),
    checksum: row.checksum,
    downloadedAt: row.downloaded_at,
    createdAt: row.created_at,
  };
}

export async function insertExam(exam: Exam, db?: SQLite.SQLiteDatabase): Promise<void> {
  const conn = await resolveDb(db);
  await conn.runAsync(
    `INSERT INTO exams (id, year, level, title, edition, source_url, pdf_url, verified, checksum, downloaded_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       title = excluded.title,
       edition = excluded.edition,
       source_url = excluded.source_url,
       pdf_url = excluded.pdf_url,
       verified = excluded.verified,
       checksum = excluded.checksum,
       downloaded_at = excluded.downloaded_at;`,
    [
      exam.id,
      exam.year,
      exam.level,
      exam.title,
      exam.edition,
      exam.sourceUrl,
      exam.pdfUrl ?? null,
      flag(exam.verified),
      exam.checksum ?? null,
      exam.downloadedAt ?? null,
      exam.createdAt,
    ],
  );
}

export async function listExams(filters?: {
  level?: ExamFilterLevel;
  years?: ExamYear[];
  verifiedOnly?: boolean;
}): Promise<Exam[]> {
  const conn = await resolveDb();
  const clauses: string[] = [];
  const params: (string | number)[] = [];

  if (filters?.level && filters.level !== 'AMBOS') {
    clauses.push('level = ?');
    params.push(filters.level);
  }
  if (filters?.years && filters.years.length > 0) {
    clauses.push(`year IN (${filters.years.map(() => '?').join(', ')})`);
    params.push(...filters.years);
  }
  if (filters?.verifiedOnly) {
    clauses.push('verified = 1');
  }
  const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  const rows = await conn.getAllAsync<ExamRow>(
    `SELECT * FROM exams ${where} ORDER BY year DESC, level ASC, title ASC;`,
    params,
  );
  return rows.map(mapRow);
}

export async function getExamById(id: string): Promise<Exam | null> {
  const conn = await resolveDb();
  const row = await conn.getFirstAsync<ExamRow>('SELECT * FROM exams WHERE id = ?;', [id]);
  return row ? mapRow(row) : null;
}

export async function countVerifiedExams(): Promise<number> {
  const conn = await resolveDb();
  const row = await conn.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) AS count FROM exams WHERE verified = 1;',
  );
  return row?.count ?? 0;
}
