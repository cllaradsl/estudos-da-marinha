export interface Migration {
  version: number;
  name: string;
  sql: string;
}

export const MIGRATION_001: Migration = {
  version: 1,
  name: 'initial_schema',
  sql: `
CREATE TABLE IF NOT EXISTS exams (
  id TEXT PRIMARY KEY,
  year INTEGER NOT NULL CHECK (year BETWEEN 2024 AND 2026),
  level TEXT NOT NULL CHECK (level IN ('SUPERIOR', 'TECNICO')),
  title TEXT NOT NULL,
  edition TEXT NOT NULL,
  source_url TEXT NOT NULL,
  pdf_url TEXT,
  verified INTEGER NOT NULL DEFAULT 0 CHECK (verified IN (0, 1)),
  checksum TEXT,
  downloaded_at TEXT,
  created_at TEXT NOT NULL,
  UNIQUE (year, level, edition)
);

CREATE TABLE IF NOT EXISTS passages (
  id TEXT PRIMARY KEY,
  exam_id TEXT NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
  year INTEGER NOT NULL CHECK (year BETWEEN 2024 AND 2026),
  level TEXT NOT NULL CHECK (level IN ('SUPERIOR', 'TECNICO')),
  body_text TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS questions (
  id TEXT PRIMARY KEY,
  exam_id TEXT REFERENCES exams(id) ON DELETE SET NULL,
  question_number INTEGER,
  year INTEGER CHECK (year IS NULL OR year BETWEEN 2024 AND 2026),
  level TEXT NOT NULL CHECK (level IN ('SUPERIOR', 'TECNICO')),
  passage_id TEXT REFERENCES passages(id) ON DELETE SET NULL,
  topic TEXT NOT NULL,
  subtopic TEXT NOT NULL,
  pattern TEXT NOT NULL,
  origin TEXT NOT NULL CHECK (origin IN ('OFFICIAL', 'AI_GENERATED')),
  statement TEXT NOT NULL,
  options_json TEXT NOT NULL,
  correct_option TEXT NOT NULL CHECK (correct_option IN ('A', 'B', 'C', 'D', 'E')),
  explanation TEXT,
  style_reference_id TEXT REFERENCES questions(id) ON DELETE SET NULL,
  approved INTEGER NOT NULL DEFAULT 0 CHECK (approved IN (0, 1)),
  reviewed_by TEXT,
  reviewed_at TEXT,
  created_at TEXT NOT NULL,
  CHECK (origin <> 'OFFICIAL' OR exam_id IS NOT NULL),
  CHECK (origin <> 'AI_GENERATED' OR approved = 0 OR (reviewed_by IS NOT NULL AND reviewed_at IS NOT NULL))
);

CREATE TABLE IF NOT EXISTS mock_sessions (
  id TEXT PRIMARY KEY,
  mode TEXT NOT NULL CHECK (mode IN ('OFICIAL', 'HIBRIDO', 'FOCO_EM_FALHAS')),
  level TEXT NOT NULL CHECK (level IN ('SUPERIOR', 'TECNICO')),
  total_questions INTEGER NOT NULL DEFAULT 40,
  timer_limit_sec INTEGER NOT NULL,
  question_ids_json TEXT NOT NULL,
  started_at TEXT NOT NULL,
  finished_at TEXT,
  duration_sec INTEGER,
  score INTEGER,
  score_pct REAL,
  status TEXT NOT NULL CHECK (status IN ('IN_PROGRESS', 'SUBMITTED'))
);

CREATE TABLE IF NOT EXISTS mock_answers (
  session_id TEXT NOT NULL REFERENCES mock_sessions(id) ON DELETE CASCADE,
  question_id TEXT NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  selected_option TEXT NOT NULL CHECK (selected_option IN ('A', 'B', 'C', 'D', 'E')),
  is_correct INTEGER NOT NULL CHECK (is_correct IN (0, 1)),
  answered_at TEXT NOT NULL,
  time_spent_sec INTEGER,
  PRIMARY KEY (session_id, question_id)
);

CREATE TABLE IF NOT EXISTS mock_question_state (
  session_id TEXT NOT NULL REFERENCES mock_sessions(id) ON DELETE CASCADE,
  question_id TEXT NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  visited INTEGER NOT NULL DEFAULT 0 CHECK (visited IN (0, 1)),
  flagged_review INTEGER NOT NULL DEFAULT 0 CHECK (flagged_review IN (0, 1)),
  PRIMARY KEY (session_id, question_id)
);

CREATE TABLE IF NOT EXISTS topic_stats (
  topic TEXT NOT NULL,
  subtopic TEXT NOT NULL,
  level TEXT NOT NULL CHECK (level IN ('SUPERIOR', 'TECNICO')),
  attempts INTEGER NOT NULL DEFAULT 0,
  correct INTEGER NOT NULL DEFAULT 0,
  accuracy REAL NOT NULL DEFAULT 0,
  last_practiced_at TEXT,
  PRIMARY KEY (topic, subtopic, level)
);

CREATE TABLE IF NOT EXISTS question_reviews (
  question_id TEXT PRIMARY KEY REFERENCES questions(id) ON DELETE CASCADE,
  next_review_at TEXT NOT NULL,
  interval_days INTEGER NOT NULL DEFAULT 0,
  ease_factor REAL NOT NULL DEFAULT 2.5,
  last_result TEXT CHECK (last_result IS NULL OR last_result IN ('CORRECT', 'WRONG')),
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS study_plan_blocks (
  id TEXT PRIMARY KEY,
  week_start TEXT NOT NULL,
  day_index INTEGER NOT NULL CHECK (day_index BETWEEN 0 AND 6),
  block_type TEXT NOT NULL CHECK (block_type IN ('THEORY', 'PRACTICE', 'REVIEW', 'MOCK')),
  topic TEXT,
  subtopic TEXT,
  question_count INTEGER NOT NULL DEFAULT 0,
  estimated_minutes INTEGER NOT NULL DEFAULT 0,
  completed INTEGER NOT NULL DEFAULT 0 CHECK (completed IN (0, 1)),
  source TEXT NOT NULL DEFAULT 'AUTO' CHECK (source IN ('AUTO', 'MANUAL')),
  generated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS import_batches (
  id TEXT PRIMARY KEY,
  filename TEXT NOT NULL,
  checksum TEXT NOT NULL UNIQUE,
  imported_at TEXT NOT NULL,
  exams_count INTEGER NOT NULL DEFAULT 0,
  questions_count INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL CHECK (status IN ('IMPORTED', 'REJECTED')),
  errors_json TEXT
);

CREATE INDEX IF NOT EXISTS idx_questions_exam ON questions(exam_id);
CREATE INDEX IF NOT EXISTS idx_questions_level_origin_topic ON questions(level, origin, topic);
CREATE INDEX IF NOT EXISTS idx_questions_origin_approved ON questions(origin, approved);
CREATE INDEX IF NOT EXISTS idx_passages_exam ON passages(exam_id);
CREATE INDEX IF NOT EXISTS idx_mock_answers_session ON mock_answers(session_id);
CREATE INDEX IF NOT EXISTS idx_mock_state_session ON mock_question_state(session_id);
CREATE INDEX IF NOT EXISTS idx_mock_sessions_finished ON mock_sessions(finished_at);
CREATE INDEX IF NOT EXISTS idx_topic_stats_level_accuracy ON topic_stats(level, accuracy);
CREATE INDEX IF NOT EXISTS idx_reviews_due ON question_reviews(next_review_at);
CREATE INDEX IF NOT EXISTS idx_study_plan_week ON study_plan_blocks(week_start, day_index);
`,
};

export const MIGRATIONS: readonly Migration[] = [MIGRATION_001];
