import type {
  Availability,
  StudyPlanBlock,
  TopicStat,
} from '@/shared/types/domain';
import { clamp } from '@/shared/utils/percent';

export interface TopicWeight {
  topic: string;
  incidence: number;
  errorRate: number | null;
  weight: number;
}

export interface StudyPlanInput {
  incidenceByTopic: Record<string, number>;
  topicStats: TopicStat[];
  dueReviewCount: number;
  availability: Availability;
  weekStart: string;
  generatedAt?: string;
}

export function computeTopicWeights(
  incidenceByTopic: Record<string, number>,
  topicStats: TopicStat[],
): TopicWeight[] {
  const aggregated = new Map<string, { attempts: number; correct: number }>();
  for (const stat of topicStats) {
    const current = aggregated.get(stat.topic) ?? { attempts: 0, correct: 0 };
    current.attempts += stat.attempts;
    current.correct += stat.correct;
    aggregated.set(stat.topic, current);
  }

  const topics = new Set<string>([
    ...Object.keys(incidenceByTopic),
    ...aggregated.keys(),
  ]);

  const raw = [...topics].map((topic) => {
    const incidence = clamp(incidenceByTopic[topic] ?? 0, 0, 1);
    const stat = aggregated.get(topic);
    const errorRate = stat && stat.attempts > 0 ? 1 - stat.correct / stat.attempts : null;
    const weight = (0.2 + incidence) * (1 + (errorRate ?? 0.25) * 3);
    return { topic, incidence, errorRate, weight };
  });

  const max = Math.max(1, ...raw.map((item) => item.weight));
  return raw
    .map((item) => ({ ...item, weight: Math.round((item.weight / max) * 1000) / 1000 }))
    .sort((a, b) => b.weight - a.weight || a.topic.localeCompare(b.topic));
}

/** Gera blocos semanais respeitando o limite de minutos por dia e os dias disponíveis. */
export function generateWeeklyPlan(input: StudyPlanInput): StudyPlanBlock[] {
  const generatedAt = input.generatedAt ?? new Date().toISOString();
  const minutesPerDay = Math.round(clamp(input.availability.minutesPerDay, 15, 240));
  const days = [...new Set(input.availability.daysOfWeek)]
    .filter((day) => day >= 0 && day <= 6)
    .sort((a, b) => a - b);
  const weights = computeTopicWeights(input.incidenceByTopic, input.topicStats);

  if (days.length === 0 || weights.length === 0) return [];

  const blocks: StudyPlanBlock[] = [];
  const mockDay = minutesPerDay >= 120 ? days[days.length - 1] : null;

  const slug = (value: string) =>
    value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 32);

  days.forEach((dayIndex, dayPosition) => {
    if (dayIndex === mockDay) {
      blocks.push({
        id: `${input.weekStart}-${dayIndex}-MOCK`,
        weekStart: input.weekStart,
        dayIndex,
        blockType: 'MOCK',
        topic: null,
        subtopic: null,
        questionCount: 40,
        estimatedMinutes: minutesPerDay,
        completed: false,
        source: 'AUTO',
        generatedAt,
      });
      return;
    }

    const theoryMinutes = Math.max(10, Math.round(minutesPerDay * 0.2));
    const reviewMinutes = input.dueReviewCount > 0 ? Math.max(10, Math.round(minutesPerDay * 0.2)) : 0;
    const practiceMinutes = Math.max(15, minutesPerDay - theoryMinutes - reviewMinutes);
    const theoryTopic = weights[dayPosition % weights.length]!;
    const practiceTopic = weights[(dayPosition + 1) % weights.length]!;

    blocks.push({
      id: `${input.weekStart}-${dayIndex}-THEORY-${slug(theoryTopic.topic)}`,
      weekStart: input.weekStart,
      dayIndex,
      blockType: 'THEORY',
      topic: theoryTopic.topic,
      subtopic: null,
      questionCount: 0,
      estimatedMinutes: theoryMinutes,
      completed: false,
      source: 'AUTO',
      generatedAt,
    });

    blocks.push({
      id: `${input.weekStart}-${dayIndex}-PRACTICE-${slug(practiceTopic.topic)}`,
      weekStart: input.weekStart,
      dayIndex,
      blockType: 'PRACTICE',
      topic: practiceTopic.topic,
      subtopic: null,
      questionCount: Math.max(5, Math.round(practiceMinutes / 2.5)),
      estimatedMinutes: practiceMinutes,
      completed: false,
      source: 'AUTO',
      generatedAt,
    });

    if (reviewMinutes > 0 && input.dueReviewCount > 0) {
      blocks.push({
        id: `${input.weekStart}-${dayIndex}-REVIEW`,
        weekStart: input.weekStart,
        dayIndex,
        blockType: 'REVIEW',
        topic: null,
        subtopic: null,
        questionCount: Math.min(input.dueReviewCount, 15),
        estimatedMinutes: reviewMinutes,
        completed: false,
        source: 'AUTO',
        generatedAt,
      });
    }
  });

  return blocks;
}
