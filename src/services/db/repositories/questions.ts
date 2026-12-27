import type * as SQLite from 'expo-sqlite';
import type { ExamYear, Level, OptionKey, Question, QuestionOption } from '@/shared/types/domain';
import { resolveDb } from '../client';
import { bool, flag, nowISO, parseJson } from '../helpers';

interface QuestionRow {
  id: string;
  exam_id: string | null;
  question_number: number | null;
  year: ExamYear | null;
  level: Level;
  passage_id: string | null;
  topic: string;
  subtopic: string;
  pattern: string;
  origin: 'OFFICIAL' | 'AI_GENERATED';
  statement: string;
  options_json: string;
  correct_option: OptionKey;
  explanation: string | null;
  style_reference_id: string | null;
  approved: number;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
}

function mapRow(row: QuestionRow): Question {
  return {
    id: row.id,
    examId: row.exam_id,
    questionNumber: row.question_number,
    year: row.year,
    level: row.level,
    passageId: row.passage_id,
    topic: row.topic,
    subtopic: row.subtopic,
    pattern: row.pattern,
    origin: row.origin,
    statement: row.statement,
    options: parseJson<QuestionOption[]>(row.options_json),
    correctOption: row.correct_option,
    explanation: row.explanation,
    styleReferenceId: row.style_reference_id,
    approved: bool(row.approved),
    reviewedBy: row.reviewed_by,
    reviewedAt: row.reviewed_at,
    createdAt: row.created_at,
  };
}

export async function insertQuestion(question: Question, db?: SQLite.SQLiteDatabase): Promise<void> {
  const conn = await resolveDb(db);
  await conn.runAsync(
    `INSERT INTO questions (
      id, exam_id, question_number, year, level, passage_id, topic, subtopic, pattern,
      origin, statement, options_json, correct_option, explanation, style_reference_id,
      approved, reviewed_by, reviewed_at, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      exam_id = excluded.exam_id,
      question_number = excluded.question_number,
      year = excluded.year,
      level = excluded.level,
      passage_id = excluded.passage_id,
      topic = excluded.topic,
      subtopic = excluded.subtopic,
      pattern = excluded.pattern,
      origin = excluded.origin,
      statement = excluded.statement,
      options_json = excluded.options_json,
      correct_option = excluded.correct_option,
      explanation = excluded.explanation,
      style_reference_id = excluded.style_reference_id,
      approved = excluded.approved,
      reviewed_by = excluded.reviewed_by,
      reviewed_at = excluded.reviewed_at;`,
    [
      question.id,
      question.examId ?? null,
      question.questionNumber ?? null,
      question.year ?? null,
      question.level,
      question.passageId ?? null,
      question.topic,
      question.subtopic,
      question.pattern,
      question.origin,
      question.statement,
      JSON.stringify(question.options),
      question.correctOption,
      question.explanation ?? null,
      question.styleReferenceId ?? null,
      flag(question.approved),
      question.reviewedBy ?? null,
      question.reviewedAt ?? null,
      question.createdAt || nowISO(),
    ],
  );
}

export interface QuestionQuery {
  level?: Level;
  years?: ExamYear[];
  origin?: 'OFFICIAL' | 'AI_GENERATED';
  approvedOnly?: boolean;
  topics?: string[];
  examId?: string;
}

export async function listQuestions(query: QuestionQuery = {}): Promise<Question[]> {
  const conn = await resolveDb();
  const clauses: string[] = [];
  const params: (string | number)[] = [];

  if (query.level) {
    clauses.push('level = ?');
    params.push(query.level);
  }
  if (query.years && query.years.length > 0) {
    clauses.push(`year IN (${query.years.map(() => '?').join(', ')})`);
    params.push(...query.years);
  }
  if (query.origin) {
    clauses.push('origin = ?');
    params.push(query.origin);
  }
  if (query.approvedOnly) {
    clauses.push('approved = 1');
  }
  if (query.topics && query.topics.length > 0) {
    clauses.push(`topic IN (${query.topics.map(() => '?').join(', ')})`);
    params.push(...query.topics);
  }
  if (query.examId) {
    clauses.push('exam_id = ?');
    params.push(query.examId);
  }
  const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  const rows = await conn.getAllAsync<QuestionRow>(
    `SELECT * FROM questions ${where} ORDER BY year DESC, exam_id, question_number, id;`,
    params,
  );
  return rows.map(mapRow);
}

export async function getQuestionById(id: string): Promise<Question | null> {
  const conn = await resolveDb();
  const row = await conn.getFirstAsync<QuestionRow>('SELECT * FROM questions WHERE id = ?;', [id]);
  return row ? mapRow(row) : null;
}

export async function getQuestionsByIds(ids: string[]): Promise<Question[]> {
  if (ids.length === 0) return [];
  const conn = await resolveDb();
  const placeholders = ids.map(() => '?').join(', ');
  const rows = await conn.getAllAsync<QuestionRow>(
    `SELECT * FROM questions WHERE id IN (${placeholders});`,
    ids,
  );
  const byId = new Map(rows.map((row) => [row.id, mapRow(row)]));
  // Preserva a ordem do snapshot do simulado.
  return ids.map((id) => byId.get(id)).filter((q): q is Question => q !== undefined);
}

export async function listDistinctTopics(): Promise<string[]> {
  const conn = await resolveDb();
  const rows = await conn.getAllAsync<{ topic: string }>(
    'SELECT DISTINCT topic FROM questions ORDER BY topic ASC;',
  );
  return rows.map((row) => row.topic);
}

export interface DistributionRow {
  key: string;
  count: number;
}

/** Contagem agregada exclusivamente de questões oficiais de provas verificadas. */
export async function getOfficialDistribution(params: {
  level?: Level;
  years?: ExamYear[];
  topic?: string | null;
  groupBy: 'topic' | 'subtopic' | 'pattern';
}): Promise<DistributionRow[]> {
  const conn = await resolveDb();
  const clauses = [
    "q.origin = 'OFFICIAL'",
    'q.approved = 1',
    'e.verified = 1',
  ];
  const values: (string | number)[] = [];

  if (params.level) {
    clauses.push('q.level = ?');
    values.push(params.level);
  }
  if (params.years && params.years.length > 0) {
    clauses.push(`q.year IN (${params.years.map(() => '?').join(', ')})`);
    values.push(...params.years);
  }
  if (params.topic) {
    clauses.push('q.topic = ?');
    values.push(params.topic);
  }

  const rows = await conn.getAllAsync<{ key: string; count: number }>(
    `SELECT q.${params.groupBy} AS key, COUNT(*) AS count
     FROM questions q
     INNER JOIN exams e ON e.id = q.exam_id
     WHERE ${clauses.join(' AND ')}
     GROUP BY q.${params.groupBy}
     ORDER BY count DESC, key ASC;`,
    values,
  );
  return rows;
}

export async function countOfficialQuestions(params: {
  level?: Level;
  years?: ExamYear[];
  topic?: string | null;
}): Promise<number> {
  const conn = await resolveDb();
  const clauses = [
    "q.origin = 'OFFICIAL'",
    'q.approved = 1',
    'e.verified = 1',
  ];
  const values: (string | number)[] = [];
  if (params.level) {
    clauses.push('q.level = ?');
    values.push(params.level);
  }
  if (params.years && params.years.length > 0) {
    clauses.push(`q.year IN (${params.years.map(() => '?').join(', ')})`);
    values.push(...params.years);
  }
  if (params.topic) {
    clauses.push('q.topic = ?');
    values.push(params.topic);
  }
  const row = await conn.getFirstAsync<{ count: number }>(
    `SELECT COUNT(*) AS count FROM questions q INNER JOIN exams e ON e.id = q.exam_id WHERE ${clauses.join(' AND ')};`,
    values,
  );
  return row?.count ?? 0;
}

export async function countAllQuestions(): Promise<number> {
  const conn = await resolveDb();
  const row = await conn.getFirstAsync<{ count: number }>('SELECT COUNT(*) AS count FROM questions;');
  return row?.count ?? 0;
}
