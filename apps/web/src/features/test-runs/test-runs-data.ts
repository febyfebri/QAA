import type { TestRunContract, TestRunResultContract } from '@qa/shared';

export type TestRunStatus =
  | 'Running'
  | 'Failed'
  | 'Passed'
  | 'Partially failed'
  | 'Queued'
  | 'Cancelled';

export type TestRunItem = {
  id: string;
  apiId: string;
  suite: string;
  subtitle: string;
  branch: string;
  type: 'Mixed' | 'UI' | 'API';
  status: TestRunStatus;
  progressCurrent?: number;
  progressTotal?: number;
  passed: number;
  failed: number;
  skipped: number;
  environment: string;
  browsers: string[];
  triggerType: string;
  triggeredBy: string;
  startedAt: string;
  duration: string;
  error: string | null;
};

export type RunResultItem = {
  id: string;
  title: string;
  suite: string;
  kind: 'UI' | 'API';
  status: 'Passed' | 'Failed' | 'Flaky' | 'Skipped';
  duration: string;
  note?: string;
  error: string | null;
  artifacts: string[];
};

function toStatus(status: string, passed: number, failed: number): TestRunStatus {
  switch (status) {
    case 'running':
      return 'Running';
    case 'queued':
      return 'Queued';
    case 'passed':
      return 'Passed';
    case 'failed':
      return failed > 0 && passed > 0 ? 'Partially failed' : 'Failed';
    case 'cancelled':
      return 'Cancelled';
    default:
      return 'Queued';
  }
}

export function formatDuration(ms: number | null | undefined): string {
  if (ms === null || ms === undefined) return '—';
  if (ms < 1000) return `${ms}ms`;
  if (ms < 60_000) return `${(ms / 1000).toFixed(1)}s`;
  const minutes = Math.floor(ms / 60_000);
  const seconds = Math.round((ms % 60_000) / 1000);
  return `${minutes}m ${seconds}s`;
}

export function formatRelativeTime(iso: string | null): string {
  if (!iso) return 'Just now';
  const diffMs = Date.now() - new Date(iso).getTime();
  if (Number.isNaN(diffMs) || diffMs < 0) return 'Just now';
  const minutes = Math.floor(diffMs / 60_000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

export function formatDateTime(iso: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export function toRunItem(run: TestRunContract): TestRunItem {
  const status = toStatus(run.status, run.passed, run.failed);
  const total = run.testCaseIds.length;

  return {
    id: `#${run.id}`,
    apiId: run.id,
    suite: run.suiteName ?? 'Ad-hoc run',
    subtitle: run.name,
    branch: '',
    type: run.type,
    status,
    progressCurrent: status === 'Running' ? run.results.length : undefined,
    progressTotal: status === 'Running' ? total : undefined,
    passed: run.passed,
    failed: run.failed,
    skipped: run.skipped,
    environment: run.environmentName ?? 'Custom',
    browsers: run.browsers,
    triggerType: run.trigger,
    triggeredBy: run.triggeredBy,
    startedAt: formatRelativeTime(run.startedAt ?? run.queuedAt),
    duration:
      run.durationMs !== null
        ? formatDuration(run.durationMs)
        : status === 'Running' || status === 'Queued'
          ? '…'
          : '—',
    error: run.error,
  };
}

export function toRunResultItem(run: TestRunContract, result: TestRunResultContract): RunResultItem {
  const status: RunResultItem['status'] =
    result.status === 'passed'
      ? 'Passed'
      : result.status === 'failed'
        ? 'Failed'
        : result.status === 'skipped'
          ? 'Skipped'
          : 'Flaky';

  return {
    id: result.id,
    title: `${result.testCaseId.slice(0, 12)} · ${result.name}`,
    suite: run.suiteName ?? 'Ad-hoc run',
    kind: run.type === 'API' ? 'API' : 'UI',
    status,
    duration: formatDuration(result.durationMs),
    note: result.error ? result.error.split('\n')[0].slice(0, 80) : undefined,
    error: result.error,
    artifacts: result.artifacts,
  };
}
