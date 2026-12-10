export type CoursePlanStatus = 'UNASSIGNED' | 'PLANNED' | 'IN_PROGRESS' | 'COMPLETED';
export type CourseTaskStatus = 'PASSED' | 'FAILED' | 'STUB';
export type CoursePlanFilter = 'ALL' | CoursePlanStatus;
export type TopicWorkspaceTab = 'theory' | 'quiz' | 'code';

export interface CourseQuizQuestionView {
  id: string;
  prompt: string;
  codeSnippet?: string;
  options: string[];
}

export interface CourseQuizQuestionFeedback {
  questionId: string;
  selectedIndex: number | null;
  correctIndex: number;
  isCorrect: boolean;
  explanation: string;
}

export interface CourseTestLog {
  test: string;
  error?: string;
}

export interface CourseTopicProgress {
  planStatus: CoursePlanStatus;
  assignedNote: string;
  targetDate: string | null;
  theoryCompleted: boolean;
  quizScore: number | null;
  quizTotal: number;
  quizPassed: boolean;
  quizAnswers: Record<string, number>;
  quizFeedback: CourseQuizQuestionFeedback[];
  updatedAt: string | null;
}

export interface CourseTopicTaskView {
  id: string;
  title: string;
  description: string;
  entryFile: string;
  testSuite: string;
  status: CourseTaskStatus;
  testsTotal: number;
  testsPassed: number;
  testsFailed: number;
  durationMs: number | null;
  lastLogs: CourseTestLog[];
  lastRunAt: string | null;
}

export interface CourseTopicView {
  id: string;
  moduleId: string;
  order: number;
  globalOrder: number;
  folderPath: string;
  title: string;
  bookRef: string;
  summary: string;
  description: string;
  keyConcepts: string[];
  prerequisites: string[];
  difficulty: 'easy' | 'medium' | 'hard';
  estimatedMinutes: number;
  theoryMarkdown: string;
  quizQuestions: CourseQuizQuestionView[];
  task: CourseTopicTaskView;
  progress: CourseTopicProgress;
}

export interface CourseModuleView {
  id: string;
  folderPath: string;
  order: number;
  title: string;
  subtitle: string;
  bookChapter: string;
  description: string;
  icon: string;
  color: string;
  prerequisites: string[];
  topicsCount: number;
  plannedCount: number;
  theoryDoneCount: number;
  quizDoneCount: number;
  codeDoneCount: number;
  completionPercent: number;
}

export interface CsCoursePayload {
  dbConnected: boolean;
  dbError: string | null;
  dbTarget: string;
  courseRoot: string;
  book: {
    title: string;
    author: string;
    language: string;
  };
  modules: CourseModuleView[];
  topics: CourseTopicView[];
  lastRunTimestamp: string | null;
}

export interface CsCourseMetrics {
  topicsTotal: number;
  plannedCount: number;
  theoryDone: number;
  quizDone: number;
  codeDone: number;
  completionPercent: number;
}
