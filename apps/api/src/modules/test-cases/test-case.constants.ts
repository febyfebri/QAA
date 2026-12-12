export const TEST_CASE_TYPES = ['UI', 'API'] as const;
export const TEST_CASE_PRIORITIES = ['Critical', 'High', 'Medium', 'Low'] as const;
export const TEST_CASE_STATUSES = ['Ready', 'Draft', 'Deprecated'] as const;
export const TEST_CASE_RESULTS = ['Passed', 'Failed', 'Flaky', 'Not run'] as const;
export const TEST_CASE_BROWSERS = ['Chromium', 'Firefox', 'WebKit'] as const;

export interface TestCaseSettings {
  browsers: string[];
  viewport: string;
  timeoutMs: number;
  retries: number;
  continueOnFailure: boolean;
}

export const DEFAULT_TEST_CASE_SETTINGS: TestCaseSettings = {
  browsers: ['Chromium'],
  viewport: '1440 x 900 (Desktop)',
  timeoutMs: 30000,
  retries: 2,
  continueOnFailure: false,
};
