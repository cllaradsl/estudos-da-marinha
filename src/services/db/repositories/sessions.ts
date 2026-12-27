import type * as SQLite from 'expo-sqlite';
import type { Level, MockMode, MockSession, SessionStatus } from '@/shared/types/domain';
import { resolveDb } from '../client';
import { parseJson } from '../helpers';

interface SessionRow {
  id: string;
  mode: MockMode;
  level: Level;
  total_questions: number;
  timer_limit_sec: number;
  question_ids_json: string;
  started_at: string;
  finished_at: string | null;
  duration_sec: number | null;
  score: number | null;
  score_pct: number | null;
  status: SessionStatus;
}

function mapRow(row: SessionRow): MockSession {
  return {
    id: row.id,
    mode: row.mode,
    level: row.level,
    totalQuestions: row.total_questions,
    timerLimitSec: row.timer_limit_sec,
    questionIds: parseJson<string[]>(row.question_ids_json),
    startedAt: row.started_at,
    finishedAt: row.finished_at,
    durationSec: row.duration_sec,
    score: row.score,
    scorePct: row.score_pct,
    status: row.status,
  };
}

export async function insertSession(session: MockSession, db?: SQLite.SQLiteDatabase): Promise<void> {
  const conn = await resolveDb(db);
  await conn.runAsync(
    `INSERT INTO mock_sessions (
      id, mode, level, total_questions, timer_limit_sec, question_ids_json,
      started_at, finished_at, duration_sec, score, score_pct, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
    [
      session.id,
      session.mode,
      session.level,
      session.totalQuestions,
      session.timerLimitSec,
      JSON.stringify(session.questionIds),
      session.startedAt,
      session.finishedAt ?? null,
      session.durationSec ?? null,
      session.score ?? null,
      session.scorePct ?? null,
      session.status,
    ],
  );
}

export async function getSessionById(id: string): Promise<MockSession | null> {
  const conn = await resolveDb();
  const row = await conn.getFirstAsync<SessionRow>('SELECT * FROM mock_sessions WHERE id = ?;', [id]);
  return row ? mapRow(row) : null;
}

export async function listSessions(limit = 30): Promise<MockSession[]> {
  const conn = await resolveDb();
  const rows = await conn.getAllAsync<SessionRow>(
    `SELECT * FROM mock_sessions ORDER BY started_at DESC LIMIT ?;`,
    [limit],
  );
  return rows.map(mapRow);
}

export async function finishSession(params: {
  id: string;
  finishedAt: string;
  durationSec: number;
  score: number;
  scorePct: number;
}, db?: SQLite.SQLiteDatabase): Promise<void> {
  const conn = await resolveDb(db);
  await conn.runAsync(
    `UPDATE mock_sessions
     SET status = 'SUBMITTED', finished_at = ?, duration_sec = ?, score = ?, score_pct = ?
     WHERE id = ? AND status = 'IN_PROGRESS';`,
    [params.finishedAt, params.durationSec, params.score, params.scorePct, params.id],
  );
}
