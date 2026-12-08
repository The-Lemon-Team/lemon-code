export type TaskRunStatus = 'PASSED' | 'FAILED' | 'STUB' | 'IN_PROGRESS' | 'NEW';
export type FocusStatus = 'INACTIVE' | 'ACTIVE' | 'PAUSED';
export type TopicMapViewMode = 'roadmap' | 'graph' | 'tasks';
export type TaskStatusFilter = 'ALL' | 'ACTIVE' | 'PASSED' | 'FAILED' | 'STUB';

export interface CodeTaskTestLog {
  test: string;
  error?: string;
  stack?: string;
}

export interface TopicClusterView {
  id: string;
  repoId: string;
  folderPath: string;
  order: number;
  title: string;
  subtitle: string;
  description: string;
  icon: string;
  color: string;
  prerequisites: string[];
  topicsCount: number;
  passedCount: number;
  failedCount: number;
  stubCount: number;
  completionPercent: number;
}

export interface TopicNodeView {
  id: string;
  repoId: string;
  clusterId: string;
  topicPath: string;
  folderPath: string;
  order: number;
  title: string;
  summary: string;
  description: string;
  keyConcepts: string[];
  prerequisites: string[];
  difficulty: 'easy' | 'medium' | 'hard';
  tags: string[];
  source: string;
  taskId: string;
  status: TaskRunStatus;
  focusStatus: FocusStatus;
  testsTotal: number;
  testsPassed: number;
  testsFailed: number;
  testsSkipped: number;
  durationMs?: number | null;
  lastRunAt?: string | null;
}

export interface CodeTaskRecord {
  id: string;
  repoId: string;
  repoName: string;
  clusterId: string;
  topicId: string;
  topicPath: string;
  folderPath: string;
  slug: string;
  title: string;
  description: string;
  difficulty: 'easy' | 'medium' | 'hard';
  tags: string[];
  testSuite: string;
  testSuites: string[];
  status: TaskRunStatus;
  focusStatus: FocusStatus;
  testsTotal: number;
  testsPassed: number;
  testsFailed: number;
  testsSkipped: number;
  durationMs?: number | null;
  lastLogs: CodeTaskTestLog[];
  lastRunAt?: string | null;
  order: number;
}

export interface CodeRepoView {
  id: string;
  name: string;
  localPath: string;
  defaultTags: string[];
  tasksCount: number;
  passedCount: number;
  failedCount: number;
  stubCount: number;
  lastSyncAt: string | null;
  isWatching: boolean;
}

export interface TestRunRecord {
  id: string;
  repoId: string;
  runner: string;
  totalTasks: number;
  completedTasks: number;
  failedTasks: number;
  stubTasks: number;
  totalTests: number;
  passedTests: number;
  failedTests: number;
  durationMs: number | null;
  createdAt: string;
}

export interface TaskEventRecord {
  id: string;
  taskId: string;
  source: string;
  eventType: string;
  payload: Record<string, unknown>;
  createdAt: string;
}

export interface TopicMapPayload {
  dbConnected: boolean;
  dbError: string | null;
  repos: CodeRepoView[];
  clusters: TopicClusterView[];
  topics: TopicNodeView[];
  tasks: CodeTaskRecord[];
  recentRuns: TestRunRecord[];
}

export interface CodeLabMetrics {
  total: number;
  active: number;
  passed: number;
  failed: number;
  stub: number;
  testsTotal: number;
  testsPassed: number;
  completionPercent: number;
}

export enum FlowType {
  CONTEXT = 'CONTEXT',
  MUTEX = 'MUTEX',
  OBSERVER = 'OBSERVER',
  FSM = 'FSM',
  TIMER = 'TIMER',
}

export enum FlowStatus {
  INACTIVE = 'INACTIVE',
  ACTIVE = 'ACTIVE',
  PAUSED = 'PAUSED',
  PROCESSING = 'PROCESSING',
}

export interface Flow {
  id: string;
  name: string;
  description?: string;
  type: FlowType;
  status: FlowStatus;
}
