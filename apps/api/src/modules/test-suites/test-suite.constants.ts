export const TEST_SUITE_ENVIRONMENTS = [
  'Local',
  'Development',
  'Staging',
  'Production',
] as const;
export type TestSuiteEnvironment = (typeof TEST_SUITE_ENVIRONMENTS)[number];

export const TEST_SUITE_BROWSERS = ['Chromium', 'Firefox', 'WebKit'] as const;
export type TestSuiteBrowser = (typeof TEST_SUITE_BROWSERS)[number];

export const TEST_SUITE_RUN_MODES = ['sequential', 'parallel'] as const;
export type TestSuiteRunMode = (typeof TEST_SUITE_RUN_MODES)[number];

export const TEST_SUITE_STATUSES = ['Passed', 'Failed', 'Flaky'] as const;
export type TestSuiteStatus = (typeof TEST_SUITE_STATUSES)[number];
