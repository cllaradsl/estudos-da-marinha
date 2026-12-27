import type * as SQLite from 'expo-sqlite';
import type { QuestionReview } from '@/shared/types/domain';
import { resolveDb } from '../client';
import { nowISO } from '../helpers';
import { computeNextReview } from '@/services/calculation/spacedRepetition';

interface ReviewRow {
  question_id: string;
  next_review_at: string;
  interval_days: number;
  ease_factor: number;
  last_result: 'CORRECT' | 'WRONG' | null;
  updated_at: string;
}

function mapRow(row: ReviewRow): QuestionReview {
  return {
    questionId: row.question_id,
    nextReviewAt: row.next_review_at,
    intervalDays: row.interval_days,
    easeFactor: row.ease_factor,
    lastResult: row.last_result,
    updatedAt: row.updated_at,
  };
}

export async function upsertReview(
  review: QuestionReview,
  db?: SQLite.SQLiteDatabase,
): Promise<void> {
  const conn = await resolveDb(db);
  await conn.runAsync(
    `INSERT INTO question_reviews (question_id, next_review_at, interval_days, ease_factor, last_result, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(question_id) DO UPDATE SET
       next_review_at = excluded.next_review_at,
       interval_days = excluded.interval_days,
       ease_factor = excluded.ease_factor,
       last_result = excluded.last_result,
       updated_at = excluded.updated_at;`,
    [
      review.questionId,
      review.nextReviewAt,
      review.intervalDays,
      review.easeFactor,
      review.lastResult ?? null,
      review.updatedAt || nowISO(),
    ],
  );
}

export async function listDueReviews(now: Date = new Date()): Promise<QuestionReview[]> {
  const conn = await resolveDb();
  const rows = await conn.getAllAsync<ReviewRow>(
    'SELECT * FROM question_reviews WHERE next_review_at <= ? ORDER BY next_review_at ASC;',
    [now.toISOString()],
  );
  return rows.map(mapRow);
}

export async function getReviewByQuestionId(questionId: string): Promise<QuestionReview | null> {
  const conn = await resolveDb();
  const row = await conn.getFirstAsync<ReviewRow>(
    'SELECT * FROM question_reviews WHERE question_id = ?;',
    [questionId],
  );
  return row ? mapRow(row) : null;
}

export async function applyAnswersToReviews(
  sessionId: string,
  db?: SQLite.SQLiteDatabase,
): Promise<void> {
  const conn = await resolveDb(db);
  const answers = await conn.getAllAsync<{
    question_id: string;
    is_correct: number;
  }>(
    `SELECT question_id, is_correct FROM mock_answers WHERE session_id = ?;`,
    [sessionId],
  );
  for (const answer of answers) {
    const row = await conn.getFirstAsync<ReviewRow>(
      'SELECT * FROM question_reviews WHERE question_id = ?;',
      [answer.question_id],
    );
    const existing = row ? mapRow(row) : null;
    const next = computeNextReview(
      answer.is_correct === 1,
      existing ?? {
        questionId: answer.question_id,
        nextReviewAt: nowISO(),
        intervalDays: 0,
        easeFactor: 2.5,
        lastResult: null,
        updatedAt: nowISO(),
      },
    );
    await upsertReview(next, conn);
  }
}
