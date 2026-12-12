export const TEST_RUN_STATUSES = [
  'queued',
  'running',
  'passed',
  'failed',
  'cancelled',
] as const;

export const TEST_RUN_TRIGGERS = ['Manual', 'Schedule', 'CI/CD', 'API'] as const;

export const TEST_RUN_TYPES = ['UI', 'API', 'Mixed'] as const;

export const TEST_RUN_BROWSERS = ['Chromium', 'Firefox', 'WebKit'] as const;

export const DEFAULT_PROJECT_ID = 'acme-storefront';
export const DEFAULT_TIMEOUT_MS = 30_000;
export const BASE_URL_VARIABLE = 'baseUrl';
