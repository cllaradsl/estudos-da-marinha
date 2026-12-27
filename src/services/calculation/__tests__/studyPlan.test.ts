import { describe, expect, it } from 'vitest';
import { computeTopicWeights, generateWeeklyPlan } from '../studyPlan';
import type { TopicStat } from '@/shared/types/domain';

const stats: TopicStat[] = [
  { topic: 'REGENCIA', subtopic: 'S', level: 'SUPERIOR', attempts: 10, correct: 2, accuracy: 20 },
  { topic: 'CRASE', subtopic: 'S', level: 'SUPERIOR', attempts: 10, correct: 9, accuracy: 90 },
];

describe('studyPlan', () => {
  it('ordena tópicos por incidência e taxa de erro', () => {
    const weights = computeTopicWeights({ CRASE: 1, REGENCIA: 0.3 }, stats);
    expect(weights[0]?.topic).toBe('REGENCIA');
    expect(weights[weights.length - 1]?.topic).toBe('CRASE');
    expect(weights.every((w) => w.weight >= 0 && w.weight <= 1)).toBe(true);
  });

  it('inclui simulado de 40 questões quando há ≥ 120 min/dia e respeita o limite diário', () => {
    const blocks = generateWeeklyPlan({
      incidenceByTopic: { CRASE: 0.8, REGENCIA: 0.4 },
      topicStats: stats,
      dueReviewCount: 5,
      availability: { minutesPerDay: 120, daysOfWeek: [1, 3, 6] },
      weekStart: '2026-01-04',
    });
    const mock = blocks.filter((b) => b.blockType === 'MOCK');
    expect(mock).toHaveLength(1);
    expect(mock[0]?.questionCount).toBe(40);
    for (const day of [1, 3, 6]) {
      const dayMinutes = blocks
        .filter((b) => b.dayIndex === day)
        .reduce((sum, b) => sum + b.estimatedMinutes, 0);
      expect(dayMinutes).toBeLessThanOrEqual(120);
    }
    expect(blocks.some((b) => b.blockType === 'REVIEW')).toBe(true);
  });

  it('omite simulado quando disponibilidade diária é insuficiente', () => {
    const blocks = generateWeeklyPlan({
      incidenceByTopic: { CRASE: 1 },
      topicStats: [],
      dueReviewCount: 0,
      availability: { minutesPerDay: 60, daysOfWeek: [1, 2] },
      weekStart: '2026-01-04',
    });
    expect(blocks.some((b) => b.blockType === 'MOCK')).toBe(false);
    expect(blocks.length).toBeGreaterThan(0);
  });
});
