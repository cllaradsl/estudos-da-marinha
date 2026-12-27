import type * as SQLite from 'expo-sqlite';
import type { BlockType, StudyPlanBlock } from '@/shared/types/domain';
import { resolveDb } from '../client';
import { runInTransaction } from '../transaction';
import { bool, flag, nowISO } from '../helpers';

interface BlockRow {
  id: string;
  week_start: string;
  day_index: number;
  block_type: BlockType;
  topic: string | null;
  subtopic: string | null;
  question_count: number;
  estimated_minutes: number;
  completed: number;
  source: 'AUTO' | 'MANUAL';
  generated_at: string;
}

function mapRow(row: BlockRow): StudyPlanBlock {
  return {
    id: row.id,
    weekStart: row.week_start,
    dayIndex: row.day_index,
    blockType: row.block_type,
    topic: row.topic,
    subtopic: row.subtopic,
    questionCount: row.question_count,
    estimatedMinutes: row.estimated_minutes,
    completed: bool(row.completed),
    source: row.source,
    generatedAt: row.generated_at,
  };
}

export async function replaceStudyPlanBlocks(
  weekStart: string,
  blocks: StudyPlanBlock[],
  db?: SQLite.SQLiteDatabase,
): Promise<void> {
  const work = async (conn: SQLite.SQLiteDatabase) => {
    await conn.runAsync('DELETE FROM study_plan_blocks WHERE week_start = ?;', [weekStart]);
    for (const block of blocks) {
      await conn.runAsync(
        `INSERT INTO study_plan_blocks (
          id, week_start, day_index, block_type, topic, subtopic,
          question_count, estimated_minutes, completed, source, generated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        [
          block.id,
          block.weekStart,
          block.dayIndex,
          block.blockType,
          block.topic ?? null,
          block.subtopic ?? null,
          block.questionCount,
          block.estimatedMinutes,
          flag(block.completed),
          block.source,
          block.generatedAt || nowISO(),
        ],
      );
    }
  };
  if (db) {
    await work(db);
    return;
  }
  await runInTransaction(work);
}

export async function listStudyPlanBlocks(weekStart?: string): Promise<StudyPlanBlock[]> {
  const conn = await resolveDb();
  const rows = weekStart
    ? await conn.getAllAsync<BlockRow>(
        'SELECT * FROM study_plan_blocks WHERE week_start = ? ORDER BY day_index, block_type;',
        [weekStart],
      )
    : await conn.getAllAsync<BlockRow>(
        'SELECT * FROM study_plan_blocks ORDER BY week_start DESC, day_index, block_type;',
      );
  return rows.map(mapRow);
}

export async function setBlockCompleted(id: string, completed: boolean): Promise<void> {
  const conn = await resolveDb();
  await conn.runAsync('UPDATE study_plan_blocks SET completed = ? WHERE id = ?;', [
    flag(completed),
    id,
  ]);
}
