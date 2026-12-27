import type {
  MockMode,
  Question,
  TopicStat,
  MockAnswer,
} from '@/shared/types/domain';
import { clamp } from '@/shared/utils/percent';
import { createRng, weightedSampleWithoutReplacement } from '@/shared/utils/weightedPick';

export interface MockAssemblyInput {
  questions: Question[];
  mode: MockMode;
  count?: number;
  topicStats?: TopicStat[];
  /** Incidência normalizada (0..1) por tópico, calculada sobre provas 2024–2026. */
  incidenceByTopic?: Record<string, number>;
  recentQuestionIds?: string[];
  generatedRatio?: number;
  rng?: () => number;
}

export interface MockAssemblyResult {
  questions: Question[];
  composition: { official: number; generated: number };
  warnings: string[];
  canStart: boolean;
}

function incidenceWeight(question: Question, incidence: Record<string, number>): number {
  return 0.2 + clamp(incidence[question.topic] ?? 0, 0, 1);
}

function errorMultiplier(question: Question, stats: TopicStat[]): number {
  const related = stats.filter((s) => s.topic === question.topic);
  if (related.length === 0) return 1;
  const attempts = related.reduce((sum, s) => sum + s.attempts, 0);
  const correct = related.reduce((sum, s) => sum + s.correct, 0);
  if (attempts === 0) return 1;
  const errorRate = 1 - correct / attempts;
  return 1 + errorRate * 4;
}

export function normalizeIncidence(questions: Question[]): Record<string, number> {
  const counts = new Map<string, number>();
  for (const question of questions) {
    if (question.origin === 'OFFICIAL' && question.approved) {
      counts.set(question.topic, (counts.get(question.topic) ?? 0) + 1);
    }
  }
  const max = Math.max(1, ...counts.values());
  return Object.fromEntries([...counts.entries()].map(([topic, count]) => [topic, count / max]));
}

export function assembleMockExam(input: MockAssemblyInput): MockAssemblyResult {
  const count = input.count ?? 40;
  const ratio = clamp(input.generatedRatio ?? 0.3, 0, 1);
  const rng = input.rng ?? createRng(Date.now());
  const incidence = input.incidenceByTopic ?? normalizeIncidence(input.questions);
  const stats = input.topicStats ?? [];
  const recent = new Set(input.recentQuestionIds ?? []);
  const warnings: string[] = [];

  const pool = input.questions.filter((q) => q.approved);
  const officialPool = pool.filter((q) => q.origin === 'OFFICIAL');
  const generatedPool = pool.filter((q) => q.origin === 'AI_GENERATED');

  const byIncidence = (q: Question) =>
    incidenceWeight(q, incidence) * (recent.has(q.id) ? 0.15 : 1);
  const byWeakness = (q: Question) =>
    incidenceWeight(q, incidence) * errorMultiplier(q, stats) * (recent.has(q.id) ? 0.15 : 1);

  let selected: Question[] = [];

  if (input.mode === 'OFICIAL') {
    selected = weightedSampleWithoutReplacement(officialPool, byIncidence, count, rng);
    if (selected.length < count) {
      warnings.push(
        `Disponíveis apenas ${officialPool.length} questões oficiais aprovadas para ${count} solicitadas.`,
      );
    }
  } else if (input.mode === 'HIBRIDO') {
    const targetGenerated = Math.round(count * ratio);
    const targetOfficial = count - targetGenerated;

    const pickedOfficial = weightedSampleWithoutReplacement(
      officialPool,
      byIncidence,
      targetOfficial,
      rng,
    );
    // Inéditas aprovadas são amostradas uniformemente (não possuem incidência oficial).
    const generatedSample = weightedSampleWithoutReplacement(
      generatedPool,
      (q) => (recent.has(q.id) ? 0.15 : 1),
      targetGenerated,
      rng,
    );

    const officialShortfall = targetOfficial - pickedOfficial.length;
    const generatedShortfall = targetGenerated - generatedSample.length;
    const extraGenerated =
      officialShortfall > 0
        ? weightedSampleWithoutReplacement(
            generatedPool.filter((q) => !generatedSample.includes(q)),
            () => 1,
            officialShortfall,
            rng,
          )
        : [];
    const extraOfficial =
      generatedShortfall > 0
        ? weightedSampleWithoutReplacement(
            officialPool.filter((q) => !pickedOfficial.includes(q)),
            byIncidence,
            generatedShortfall,
            rng,
          )
        : [];

    selected = [...pickedOfficial, ...generatedSample, ...extraOfficial, ...extraGenerated];
    if (extraGenerated.length > 0) {
      warnings.push('Não havia questões oficiais suficientes; a composição foi ajustada para inéditas.');
    }
    if (extraOfficial.length > 0) {
      warnings.push('Não havia inéditas aprovadas suficientes; a composição foi ajustada para oficiais.');
    }
  } else {
    // FOCO_EM_FALHAS: pondera incidência × taxa de erro do usuário.
    selected = weightedSampleWithoutReplacement(pool, byWeakness, count, rng);
    if (selected.length < count) {
      warnings.push(`Disponíveis apenas ${pool.length} questões aprovadas para ${count} solicitadas.`);
    }
  }

  const official = selected.filter((q) => q.origin === 'OFFICIAL').length;
  return {
    questions: selected,
    composition: { official, generated: selected.length - official },
    warnings,
    canStart: selected.length === count,
  };
}

export function topicStatsAccuracyByTopic(stats: TopicStat[]): Record<string, number> {
  const grouped = new Map<string, { attempts: number; correct: number }>();
  for (const stat of stats) {
    const current = grouped.get(stat.topic) ?? { attempts: 0, correct: 0 };
    current.attempts += stat.attempts;
    current.correct += stat.correct;
    grouped.set(stat.topic, current);
  }
  return Object.fromEntries(
    [...grouped.entries()].map(([topic, value]) => [
      topic,
      value.attempts > 0 ? value.correct / value.attempts : 1,
    ]),
  );
}

export function unansweredQuestionIds(
  answers: MockAnswer[],
  questionIds: string[],
): string[] {
  const answered = new Set(answers.map((answer) => answer.questionId));
  return questionIds.filter((id) => !answered.has(id));
}
