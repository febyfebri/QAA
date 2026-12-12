export type TestStatus = 'passed' | 'failed' | 'skipped';
export type JobStatus = 'passed' | 'failed';

export interface TestResult {
  testCaseId: string;
  name: string;
  status: TestStatus;
  durationMs: number;
  error: string | null;
  artifacts: string[];
}

export interface JobResult {
  runId: string;
  status: JobStatus;
  startedAt: string;
  finishedAt: string;
  tests: TestResult[];
}
