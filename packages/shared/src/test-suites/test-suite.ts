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

export interface TestSuiteContract {
  id: string;
  name: string;
  description: string;
  parentSuiteId: string | null;
  owner: string;
  tags: string[];
  defaultEnvironment: TestSuiteEnvironment;
  browsers: TestSuiteBrowser[];
  runMode: TestSuiteRunMode;
  maxWorkers: number;
  retryCount: number;
  timeoutSeconds: number;
  stopOnFailure: boolean;
  runOnSchedule: boolean;
  cronPreset: string;
  timezone: string;
  cronExpression: string;
  notifyOnFailure: boolean;
  slackChannel: string;
  emailRecipients: string;
  status: TestSuiteStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTestSuiteInput {
  name: string;
  description?: string;
  parentSuiteId?: string | null;
  owner?: string;
  tags?: string[];
  defaultEnvironment?: TestSuiteEnvironment;
  browsers?: TestSuiteBrowser[];
  runMode?: TestSuiteRunMode;
  maxWorkers?: number;
  retryCount?: number;
  timeoutSeconds?: number;
  stopOnFailure?: boolean;
  runOnSchedule?: boolean;
  cronPreset?: string;
  timezone?: string;
  cronExpression?: string;
  notifyOnFailure?: boolean;
  slackChannel?: string;
  emailRecipients?: string;
}

export type UpdateTestSuiteInput = Partial<CreateTestSuiteInput>;

export interface TestSuiteListQuery {
  q?: string;
  owner?: string;
  tag?: string;
  status?: TestSuiteStatus;
}
