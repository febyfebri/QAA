export const TEST_RUN_STATUSES = [
  'queued',
  'running',
  'passed',
  'failed',
  'cancelled',
] as const;
export type TestRunStatus = (typeof TEST_RUN_STATUSES)[number];

export const TEST_RUN_TRIGGERS = ['Manual', 'Schedule', 'CI/CD', 'API'] as const;
export type TestRunTrigger = (typeof TEST_RUN_TRIGGERS)[number];

export const TEST_RUN_TYPES = ['UI', 'API', 'Mixed'] as const;
export type TestRunType = (typeof TEST_RUN_TYPES)[number];

export interface TestRunResultContract {
  id: string;
  testCaseId: string;
  name: string;
  status: string;
  durationMs: number;
  error: string | null;
  artifacts: string[];
  createdAt: string;
}

export interface TestRunContract {
  id: string;
  projectId: string;
  name: string;
  suiteId: string | null;
  suiteName: string | null;
  environmentId: string | null;
  environmentName: string | null;
  trigger: TestRunTrigger;
  triggeredBy: string;
  browsers: string[];
  type: TestRunType;
  status: TestRunStatus;
  error: string | null;
  queuedAt: string;
  startedAt: string | null;
  finishedAt: string | null;
  durationMs: number | null;
  passed: number;
  failed: number;
  skipped: number;
  testCaseIds: string[];
  results: TestRunResultContract[];
}

export interface CreateTestRunInput {
  name?: string;
  projectId?: string;
  suiteId?: string | null;
  environmentId: string;
  testCaseIds: string[];
  trigger?: TestRunTrigger;
  triggeredBy?: string;
  browsers?: string[];
  timeoutMs?: number;
}

export interface UpdateTestRunInput {
  name?: string;
  status?: TestRunStatus;
}

export interface TestRunListQuery {
  q?: string;
  status?: TestRunStatus;
  suiteId?: string;
  environmentId?: string;
  trigger?: TestRunTrigger;
}
