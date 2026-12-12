export type TestRunItem = {
  id: string;
  suite: string;
  subtitle: string;
  branch: string;
  type: 'Mixed' | 'UI' | 'API';
  status: 'Running' | 'Failed' | 'Passed' | 'Partially failed' | 'Queued' | 'Cancelled';
  progressCurrent?: number;
  progressTotal?: number;
  passed: number;
  failed: number;
  skipped: number;
  environment: 'Staging' | 'Production' | 'Development' | 'Local';
  browsers: ('Chromium' | 'Firefox' | 'WebKit')[];
  triggerType: 'CI/CD' | 'Manual' | 'Schedule' | 'API';
  triggeredBy: string;
  startedAt: string;
  duration: string;
};

export const testRuns: TestRunItem[] = [
  {
    id: '#R-2048',
    suite: 'Core E-Commerce',
    subtitle: 'feat/3ds-retry · a94f21c',
    branch: 'feat/3ds-retry',
    type: 'Mixed',
    status: 'Running',
    progressCurrent: 34,
    progressTotal: 120,
    passed: 32,
    failed: 2,
    skipped: 0,
    environment: 'Staging',
    browsers: ['Chromium', 'Firefox'],
    triggerType: 'CI/CD',
    triggeredBy: 'GitHub Actions',
    startedAt: '1m ago',
    duration: '48s…',
  },
  {
    id: '#R-2047',
    suite: 'Core E-Commerce',
    subtitle: 'main · 4e109bc',
    branch: 'main',
    type: 'UI',
    status: 'Failed',
    passed: 41,
    failed: 3,
    skipped: 2,
    environment: 'Staging',
    browsers: ['Chromium', 'Firefox', 'WebKit'],
    triggerType: 'Manual',
    triggeredBy: 'Sarah Kim',
    startedAt: '12m ago',
    duration: '2m 14s',
  },
  {
    id: '#R-2046',
    suite: 'API Contracts',
    subtitle: 'Cron · Every 30m',
    branch: 'main',
    type: 'API',
    status: 'Passed',
    passed: 64,
    failed: 0,
    skipped: 0,
    environment: 'Production',
    browsers: [],
    triggerType: 'Schedule',
    triggeredBy: 'Scheduled',
    startedAt: '34m ago',
    duration: '18.4s',
  },
  {
    id: '#R-2045',
    suite: 'Auth & Onboarding',
    subtitle: 'fix/pkce-cookie · 8c72d01',
    branch: 'fix/pkce-cookie',
    type: 'UI',
    status: 'Partially failed',
    passed: 19,
    failed: 1,
    skipped: 1,
    environment: 'Development',
    browsers: ['Chromium'],
    triggerType: 'CI/CD',
    triggeredBy: 'GitHub Actions',
    startedAt: '1h ago',
    duration: '54.2s',
  },
  {
    id: '#R-2044',
    suite: 'Visual Regression',
    subtitle: 'Webhook · release-v2.4',
    branch: 'main',
    type: 'UI',
    status: 'Queued',
    passed: 0,
    failed: 0,
    skipped: 0,
    environment: 'Staging',
    browsers: ['WebKit'],
    triggerType: 'API',
    triggeredBy: 'REST API',
    startedAt: 'Just now',
    duration: '—',
  },
  {
    id: '#R-2043',
    suite: 'Core E-Commerce',
    subtitle: 'chore/deps · 3b9a10e',
    branch: 'chore/deps',
    type: 'UI',
    status: 'Cancelled',
    passed: 8,
    failed: 0,
    skipped: 14,
    environment: 'Local',
    browsers: ['Chromium'],
    triggerType: 'Manual',
    triggeredBy: 'David Park',
    startedAt: '2h ago',
    duration: '19.0s',
  },
];

export type RunResultItem = {
  id: string;
  title: string;
  suite: string;
  kind: 'UI' | 'API';
  status: 'Passed' | 'Failed' | 'Flaky' | 'Skipped';
  duration: string;
  note?: string;
};

export const runResults: RunResultItem[] = [
  { id: 'TC-1024', title: 'TC-1024 · Checkout with Visa & 3DS', suite: 'Core E-Commerce', kind: 'UI', status: 'Failed', duration: '14.2s', note: '3 attempts' },
  { id: 'TC-1028', title: 'TC-1028 · Guest checkout address', suite: 'Core E-Commerce', kind: 'UI', status: 'Skipped', duration: '—' },
  { id: 'TC-1025', title: 'TC-1025 · POST /v2/cart/apply-promo', suite: 'API Contracts', kind: 'API', status: 'Failed', duration: '0.84s', note: '500' },
  { id: 'TC-1027', title: 'TC-1027 · Stripe webhook verify', suite: 'API Contracts', kind: 'API', status: 'Passed', duration: '0.21s' },
  { id: 'TC-1026', title: 'TC-1026 · OAuth2 SSO redirect', suite: 'Auth & Onboarding', kind: 'UI', status: 'Flaky', duration: '3.18s', note: 'Passed on Attempt 2' },
];

export const workerTimelines = [
  { worker: 'Worker 1', segments: [{ w: '30%', cls: 'bg-success' }, { w: '25%', cls: 'bg-destructive', title: 'TC-1024 Failed' }, { w: '40%', cls: 'bg-success' }] },
  { worker: 'Worker 2', segments: [{ w: '45%', cls: 'bg-success' }, { w: '15%', cls: 'bg-destructive', title: 'TC-1025 Failed' }, { w: '30%', cls: 'bg-success' }] },
  { worker: 'Worker 3', segments: [{ w: '55%', cls: 'bg-success' }, { w: '25%', cls: 'bg-warning', title: 'TC-1026 Flaky' }, { w: '15%', cls: 'bg-success' }] },
  { worker: 'Worker 4', segments: [{ w: '75%', cls: 'bg-success' }, { w: '15%', cls: 'bg-muted-foreground/40', title: 'Skipped' }] },
];
