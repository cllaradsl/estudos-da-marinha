import type {
  Exam,
  ExamFilters,
  ImportBatch,
  Level,
  Question,
} from '@/shared/types/domain';
import { percent } from '@/shared/utils/percent';

export interface DatasetStatus {
  examsCount: number;
  verifiedExamsCount: number;
  questionsCount: number;
  officialQuestionsCount: number;
  generatedQuestionsCount: number;
  years: number[];
  levels: Level[];
  lastImportAt: string | null;
  /** true quando não há nenhuma prova oficial verificada carregada. */
  empty: boolean;
}

export interface RankingItem {
  key: string;
  count: number;
  percent: number | null;
}

export interface AnalysisReport {
  status: DatasetStatus;
  filters: ExamFilters;
  totalOfficialQuestions: number;
  /** Percentuais são bloqueados (null) quando não há questões oficiais ingeridas. */
  percentagesAvailable: boolean;
  topicRanking: RankingItem[];
  subtopicRanking: RankingItem[];
  patternRanking: RankingItem[];
}

export interface DistributionCount {
  key: string;
  count: number;
}

export function getDatasetStatus(
  exams: Exam[],
  questions: Question[],
  batches: ImportBatch[] = [],
): DatasetStatus {
  const verified = exams.filter((exam) => exam.verified);
  const imported = batches.filter((batch) => batch.status === 'IMPORTED');
  return {
    examsCount: exams.length,
    verifiedExamsCount: verified.length,
    questionsCount: questions.length,
    officialQuestionsCount: questions.filter((q) => q.origin === 'OFFICIAL' && q.approved).length,
    generatedQuestionsCount: questions.filter((q) => q.origin === 'AI_GENERATED').length,
    years: [...new Set(verified.map((exam) => exam.year))].sort((a, b) => a - b),
    levels: [...new Set(verified.map((exam) => exam.level))].sort() as Level[],
    lastImportAt: imported.length > 0 ? imported[0]!.importedAt : null,
    empty: verified.length === 0,
  };
}

export function buildRanking(counts: DistributionCount[], total: number): RankingItem[] {
  return counts.map((item) => ({
    key: item.key,
    count: item.count,
    percent: total > 0 ? percent(item.count, total) : null,
  }));
}

export function buildAnalysisReport(params: {
  status: DatasetStatus;
  filters: ExamFilters;
  totalOfficialQuestions: number;
  topicCounts: DistributionCount[];
  subtopicCounts: DistributionCount[];
  patternCounts: DistributionCount[];
}): AnalysisReport {
  const percentagesAvailable = params.totalOfficialQuestions > 0 && !params.status.empty;
  const total = percentagesAvailable ? params.totalOfficialQuestions : 0;
  return {
    status: params.status,
    filters: params.filters,
    totalOfficialQuestions: params.totalOfficialQuestions,
    percentagesAvailable,
    topicRanking: buildRanking(params.topicCounts, total),
    subtopicRanking: buildRanking(params.subtopicCounts, total),
    patternRanking: buildRanking(params.patternCounts, total),
  };
}
