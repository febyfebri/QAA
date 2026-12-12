import type { JobResult, TestResult } from '@qa/shared';

const MAX_ERROR_LENGTH = 500;

export function toErrorMessage(error: unknown): string {
  const raw = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
  const singleLine = raw.replace(/\s+/g, ' ').trim();
  return singleLine.length > MAX_ERROR_LENGTH
    ? `${singleLine.slice(0, MAX_ERROR_LENGTH)}...`
    : singleLine;
}

export function createJobResult(
  runId: string,
  startedAt: Date,
  tests: TestResult[],
): JobResult {
  const finishedAt = new Date();
  const failed = tests.some((test) => test.status !== 'passed');

  return {
    runId,
    status: failed ? 'failed' : 'passed',
    startedAt: startedAt.toISOString(),
    finishedAt: finishedAt.toISOString(),
    tests,
  };
}
