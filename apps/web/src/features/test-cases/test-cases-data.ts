import type {
  TestCaseContract,
  TestCasePriority,
  TestCaseResult,
  TestCaseStatus,
  TestCaseType,
} from '@qa/shared';

export type CaseItem = {
  id: string;
  key: string;
  name: string;
  description: string;
  type: TestCaseType;
  suite: string;
  priority: TestCasePriority;
  status: TestCaseStatus;
  tags: string[];
  result: TestCaseResult;
  lastRun: string;
  duration: string;
  owner: string;
  initials: string;
};

export const caseOwners = ['Sarah Kim', 'Marcus Chen', 'Elena Rostova', 'David Park'];

export function initialsOf(owner: string): string {
  const initials = owner
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
  return initials || '?';
}

function relativeTime(value: string | null): string {
  if (!value) {
    return '—';
  }
  const diffMs = Date.now() - new Date(value).getTime();
  const minutes = Math.max(0, Math.round(diffMs / 60_000));
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}

function formatDuration(durationMs: number | null): string {
  return durationMs === null ? '—' : `${(durationMs / 1000).toFixed(2)}s`;
}

export function toCaseItem(
  testCase: TestCaseContract,
  suiteName?: string,
): CaseItem {
  return {
    id: testCase.id,
    key: testCase.key,
    name: testCase.name,
    description: testCase.description,
    type: testCase.type,
    suite: suiteName ?? 'Unassigned',
    priority: testCase.priority,
    status: testCase.status,
    tags: testCase.tags,
    result: testCase.lastResult,
    lastRun: relativeTime(testCase.lastRunAt),
    duration: formatDuration(testCase.durationMs),
    owner: testCase.owner || 'Unassigned',
    initials: initialsOf(testCase.owner),
  };
}
