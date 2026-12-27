import type { OptionKey, PerformanceThresholds } from './types/domain';

export const OPTION_KEYS: readonly OptionKey[] = ['A', 'B', 'C', 'D', 'E'] as const;

export const ALL_YEARS = [2024, 2025, 2026] as const;

export const DEFAULT_QUESTION_COUNT = 40;
export const DEFAULT_TIMER_MINUTES = 150;
export const DEFAULT_HYBRID_GENERATED_RATIO = 0.3;

export const DEFAULT_THRESHOLDS: PerformanceThresholds = {
  strongMin: 75,
  criticalMax: 60,
};

export const PATTERN_LABELS: Record<string, string> = {
  INTERPRETACAO_INFERENCIAL: 'Interpretação inferencial',
  INTERPRETACAO_LITERAL: 'Interpretação literal',
  REESCRITA_COESAO: 'Reescrita e coesão',
  CRASE: 'Crase',
  REGENCIA: 'Regência',
  CONCORDANCIA: 'Concordância',
  PONTUACAO: 'Pontuação',
  MORFOLOGIA: 'Morfologia',
  SEMANTICA: 'Semântica',
  VERBOS: 'Verbos',
  PRONOMES: 'Pronomes',
  OUTROS: 'Outros',
};

export function patternLabel(pattern: string): string {
  return PATTERN_LABELS[pattern] ?? pattern;
}

export const BLOCK_LABELS: Record<string, string> = {
  THEORY: 'Teoria / lei seca',
  PRACTICE: 'Bateria direcionada',
  REVIEW: 'Revisão espaçada',
  MOCK: 'Simulado de 40 questões',
};

export const MODE_LABELS: Record<string, string> = {
  OFICIAL: 'Oficial (2024–2026)',
  HIBRIDO: 'Híbrido (oficial + inéditas)',
  FOCO_EM_FALHAS: 'Foco em falhas',
};
