-- Lemon Code PostgreSQL 18 Schema (database: lemon_code_db)
-- Create database first if missing: CREATE DATABASE lemon_code_db;

CREATE TABLE IF NOT EXISTS code_repositories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  local_path TEXT UNIQUE NOT NULL,
  default_tags JSONB NOT NULL DEFAULT '[]'::jsonb,
  last_sync_at TIMESTAMPTZ,
  is_watching BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS topic_clusters (
  id TEXT PRIMARY KEY,
  repo_id TEXT NOT NULL REFERENCES code_repositories(id) ON DELETE CASCADE,
  folder_path TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  icon TEXT NOT NULL DEFAULT 'folder',
  color TEXT NOT NULL DEFAULT '#ca8a04',
  prerequisites JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_topic_clusters_repo ON topic_clusters(repo_id, sort_order);

CREATE TABLE IF NOT EXISTS topics (
  id TEXT PRIMARY KEY,
  repo_id TEXT NOT NULL REFERENCES code_repositories(id) ON DELETE CASCADE,
  cluster_id TEXT NOT NULL REFERENCES topic_clusters(id) ON DELETE CASCADE,
  topic_path TEXT NOT NULL,
  folder_path TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  title TEXT NOT NULL,
  summary TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  key_concepts JSONB NOT NULL DEFAULT '[]'::jsonb,
  prerequisites JSONB NOT NULL DEFAULT '[]'::jsonb,
  difficulty TEXT NOT NULL DEFAULT 'medium',
  tags JSONB NOT NULL DEFAULT '[]'::jsonb,
  source TEXT NOT NULL DEFAULT 'local',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_topics_cluster ON topics(cluster_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_topics_repo ON topics(repo_id);

CREATE TABLE IF NOT EXISTS code_tasks (
  id TEXT PRIMARY KEY,
  repo_id TEXT NOT NULL REFERENCES code_repositories(id) ON DELETE CASCADE,
  cluster_id TEXT REFERENCES topic_clusters(id) ON DELETE SET NULL,
  topic_id TEXT REFERENCES topics(id) ON DELETE SET NULL,
  topic_path TEXT NOT NULL DEFAULT '',
  folder_path TEXT NOT NULL DEFAULT '',
  slug TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  difficulty TEXT NOT NULL DEFAULT 'medium',
  tags JSONB NOT NULL DEFAULT '[]'::jsonb,
  test_suite TEXT NOT NULL DEFAULT '',
  test_suites JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'STUB',
  focus_status TEXT NOT NULL DEFAULT 'INACTIVE',
  tests_total INTEGER NOT NULL DEFAULT 0,
  tests_passed INTEGER NOT NULL DEFAULT 0,
  tests_failed INTEGER NOT NULL DEFAULT 0,
  tests_skipped INTEGER NOT NULL DEFAULT 0,
  duration_ms INTEGER,
  last_logs JSONB NOT NULL DEFAULT '[]'::jsonb,
  last_run_at TIMESTAMPTZ,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_code_tasks_repo ON code_tasks(repo_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_code_tasks_topic ON code_tasks(topic_id);
CREATE INDEX IF NOT EXISTS idx_code_tasks_status ON code_tasks(status);

CREATE TABLE IF NOT EXISTS test_runs (
  id TEXT PRIMARY KEY,
  repo_id TEXT NOT NULL REFERENCES code_repositories(id) ON DELETE CASCADE,
  runner TEXT NOT NULL DEFAULT 'lemon-code-jest',
  total_tasks INTEGER NOT NULL DEFAULT 0,
  completed_tasks INTEGER NOT NULL DEFAULT 0,
  failed_tasks INTEGER NOT NULL DEFAULT 0,
  stub_tasks INTEGER NOT NULL DEFAULT 0,
  total_tests INTEGER NOT NULL DEFAULT 0,
  passed_tests INTEGER NOT NULL DEFAULT 0,
  failed_tests INTEGER NOT NULL DEFAULT 0,
  duration_ms INTEGER,
  summary JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_test_runs_repo_created ON test_runs(repo_id, created_at DESC);

CREATE TABLE IF NOT EXISTS task_events (
  id TEXT PRIMARY KEY,
  task_id TEXT NOT NULL REFERENCES code_tasks(id) ON DELETE CASCADE,
  source TEXT NOT NULL DEFAULT 'lemon-code',
  event_type TEXT NOT NULL,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_task_events_task_created ON task_events(task_id, created_at DESC);

CREATE TABLE IF NOT EXISTS cs_course_progress (
  topic_id TEXT PRIMARY KEY,
  plan_status TEXT NOT NULL DEFAULT 'UNASSIGNED',
  assigned_note TEXT NOT NULL DEFAULT '',
  target_date TEXT,
  theory_completed BOOLEAN NOT NULL DEFAULT false,
  quiz_score INTEGER,
  quiz_total INTEGER NOT NULL DEFAULT 0,
  quiz_answers JSONB NOT NULL DEFAULT '{}'::jsonb,
  quiz_passed BOOLEAN NOT NULL DEFAULT false,
  task_status TEXT NOT NULL DEFAULT 'STUB',
  tests_total INTEGER NOT NULL DEFAULT 0,
  tests_passed INTEGER NOT NULL DEFAULT 0,
  tests_failed INTEGER NOT NULL DEFAULT 0,
  duration_ms INTEGER,
  last_logs JSONB NOT NULL DEFAULT '[]'::jsonb,
  last_run_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
