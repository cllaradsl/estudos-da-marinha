import type * as SQLite from 'expo-sqlite';
import type { Level, TopicStat } from '@/shared/types/domain';
import { resolveDb } from '../client';
import { nowISO } from '../helpers';

interface StatRow {
  topic: string;
  subtopic: string;
  level: Level;
  attempts: number;
  correct: number;
  accuracy: number;
  last_practiced_at: string | null;
}

function mapRow(row: StatRow): TopicStat {
  return {
    topic: row.topic,
    subtopic: row.subtopic,
    level: row.level,
    attempts: row.attempts,
    correct: row.correct,
    accuracy: row.accuracy,
    lastPracticedAt: row.last_practiced_at,
  };
}

export async function listTopicStats(level?: Level): Promise<TopicStat[]> {
  const conn = await resolveDb();
  const rows = level
    ? await conn.getAllAsync<StatRow>(
        'SELECT * FROM topic_stats WHERE level = ? ORDER BY accuracy ASC, attempts DESC;',
        [level],
      )
    : await conn.getAllAsync<StatRow>('SELECT * FROM topic_stats ORDER BY accuracy ASC, attempts DESC;');
  return rows.map(mapRow);
}

/** Atualiza o agregado de acertos por (topico, subtopic, nivel) a partir das respostas da sessão. */
export async function applySessionToTopicStats(
  sessionId: string,
  db?: SQLite.SQLiteDatabase,
): Promise<void> {
  const conn = await resolveDb(db);
  const timestamp = nowISO();
  await conn.runAsync(
    `INSERT INTO topic_stats (topic, subtopic, level, attempts, correct, accuracy, last_practiced_at)
     SELECT q.topic, q.subtopic, q.level, COUNT(*) AS attempts,
            SUM(CASE WHEN a.is_correct = 1 THEN 1 ELSE 0 END) AS correct,
            ROUND(100.0 * SUM(CASE WHEN a.is_correct = 1 THEN 1 ELSE 0 END) / COUNT(*), 1),
            ?
     FROM mock_answers a
     INNER JOIN questions q ON q.id = a.question_id
     WHERE a.session_id = ?
     GROUP BY q.topic, q.subtopic, q.level
     ON CONFLICT(topic, subtopic, level) DO UPDATE SET
       attempts = topic_stats.attempts + excluded.attempts,
       correct = topic_stats.correct + excluded.correct,
       accuracy = ROUND(100.0 * (topic_stats.correct + excluded.correct) /
                        (topic_stats.attempts + excluded.attempts), 1),
       last_practiced_at = excluded.last_practiced_at;`,
    [timestamp, sessionId],
  );
}
