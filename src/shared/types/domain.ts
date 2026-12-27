export type Level = 'SUPERIOR' | 'TECNICO';
export type ExamFilterLevel = Level | 'AMBOS';
export type ExamYear = 2024 | 2025 | 2026;
export type OptionKey = 'A' | 'B' | 'C' | 'D' | 'E';
export type QuestionOrigin = 'OFFICIAL' | 'AI_GENERATED';
export type MockMode = 'OFICIAL' | 'HIBRIDO' | 'FOCO_EM_FALHAS';
export type SessionStatus = 'IN_PROGRESS' | 'SUBMITTED';
export type BlockType = 'THEORY' | 'PRACTICE' | 'REVIEW' | 'MOCK';
export type ImportStatus = 'IMPORTED' | 'REJECTED';
export type PerformanceClass = 'STRONG' | 'CRITICAL' | 'STABLE';

export interface QuestionOption {
  key: OptionKey;
  text: string;
}

export interface Exam {
  id: string;
  year: ExamYear;
  level: Level;
  title: string;
  edition: string;
  sourceUrl: string;
  pdfUrl?: string | null;
  verified: boolean;
  checksum?: string | null;
  downloadedAt?: string | null;
  createdAt: string;
}

export interface Passage {
  id: string;
  examId: string;
  year: ExamYear;
  level: Level;
  bodyText: string;
}

export interface Question {
  id: string;
  examId?: string | null;
  questionNumber?: number | null;
  year?: ExamYear | null;
  level: Level;
  passageId?: string | null;
  topic: string;
  subtopic: string;
  pattern: string;
  origin: QuestionOrigin;
  statement: string;
  options: QuestionOption[];
  correctOption: OptionKey;
  explanation?: string | null;
  styleReferenceId?: string | null;
  approved: boolean;
  reviewedBy?: string | null;
  reviewedAt?: string | null;
  createdAt: string;
}

export interface MockSession {
  id: string;
  mode: MockMode;
  level: Level;
  totalQuestions: number;
  timerLimitSec: number;
  questionIds: string[];
  startedAt: string;
  finishedAt?: string | null;
  durationSec?: number | null;
  score?: number | null;
  scorePct?: number | null;
  status: SessionStatus;
}

export interface MockAnswer {
  sessionId: string;
  questionId: string;
  selectedOption: OptionKey;
  isCorrect: boolean;
  answeredAt: string;
  timeSpentSec?: number | null;
}

export interface MockQuestionState {
  sessionId: string;
  questionId: string;
  visited: boolean;
  flaggedReview: boolean;
}

export interface TopicStat {
  topic: string;
  subtopic: string;
  level: Level;
  attempts: number;
  correct: number;
  accuracy: number;
  lastPracticedAt?: string | null;
}

export interface QuestionReview {
  questionId: string;
  nextReviewAt: string;
  intervalDays: number;
  easeFactor: number;
  lastResult?: 'CORRECT' | 'WRONG' | null;
  updatedAt: string;
}

export interface StudyPlanBlock {
  id: string;
  weekStart: string;
  dayIndex: number;
  blockType: BlockType;
  topic?: string | null;
  subtopic?: string | null;
  questionCount: number;
  estimatedMinutes: number;
  completed: boolean;
  source: 'AUTO' | 'MANUAL';
  generatedAt: string;
}

export interface ImportBatch {
  id: string;
  filename: string;
  checksum: string;
  importedAt: string;
  examsCount: number;
  questionsCount: number;
  status: ImportStatus;
  errorsJson?: string | null;
}

export interface Availability {
  minutesPerDay: number;
  daysOfWeek: number[];
}

export interface PerformanceThresholds {
  strongMin: number;
  criticalMax: number;
}

export interface ExamFilters {
  level: ExamFilterLevel;
  years: ExamYear[];
  topic?: string | null;
}
