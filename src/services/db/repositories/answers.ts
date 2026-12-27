import type * as SQLite from 'expo-sqlite';
import type { MockAnswer, MockQuestionState, OptionKey } from '@/shared/types/domain';
import { resolveDb } from '../client';
import { bool, flag } from '../helpers';

interface AnswerRow {
  session_id: string;
  question_id: string;
  selected_option: OptionKey;
  is_correct: number;
  answered_at: string;
  time_spent_sec: number | null;
}

interface StateRow {
  session_id: string;
  question_id: string;
  visited: number;
  flagged_review: number;
}

function mapAnswer(row: AnswerRow): MockAnswer {
  return {
    sessionId: row.session_id,
    questionId: row.question_id,
    selectedOption: row.selected_option,
    isCorrect: bool(row.is_correct),
    answeredAt: row.answered_at,
    timeSpentSec: row.time_spent_sec,
  };
}

function mapState(row: StateRow): MockQuestionState {
  return {
    sessionId: row.session_id,
    questionId: row.question_id,
    visited: bool(row.visited),
    flaggedReview: bool(row.flagged_review),
  };
}

export async function saveAnswer(answer: MockAnswer, db?: SQLite.SQLiteDatabase): Promise<void> {
  const conn = await resolveDb(db);
  await conn.runAsync(
    `INSERT INTO mock_answers (session_id, question_id, selected_option, is_correct, answered_at, time_spent_sec)
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(session_id, question_id) DO UPDATE SET
       selected_option = excluded.selected_option,
       is_correct = excluded.is_correct,
       answered_at = excluded.answered_at,
       time_spent_sec = excluded.time_spent_sec;`,
    [
      answer.sessionId,
      answer.questionId,
      answer.selectedOption,
      flag(answer.isCorrect),
      answer.answeredAt,
      answer.timeSpentSec ?? null,
    ],
  );
}

export async function saveQuestionState(
  state: MockQuestionState,
  db?: SQLite.SQLiteDatabase,
): Promise<void> {
  const conn = await resolveDb(db);
  await conn.runAsync(
    `INSERT INTO mock_question_state (session_id, question_id, visited, flagged_review)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(session_id, question_id) DO UPDATE SET
       visited = excluded.visited,
       flagged_review = excluded.flagged_review;`,
    [state.sessionId, state.questionId, flag(state.visited), flag(state.flaggedReview)],
  );
}

export async function listAnswersBySession(sessionId: string): Promise<MockAnswer[]> {
  const conn = await resolveDb();
  const rows = await conn.getAllAsync<AnswerRow>(
    'SELECT * FROM mock_answers WHERE session_id = ? ORDER BY answered_at;',
    [sessionId],
  );
  return rows.map(mapAnswer);
}

export async function listQuestionStatesBySession(
  sessionId: string,
): Promise<MockQuestionState[]> {
  const conn = await resolveDb();
  const rows = await conn.getAllAsync<StateRow>(
    'SELECT * FROM mock_question_state WHERE session_id = ?;',
    [sessionId],
  );
  return rows.map(mapState);
}
