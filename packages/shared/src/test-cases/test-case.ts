export const TEST_CASE_TYPES = ['UI', 'API'] as const;
export type TestCaseType = (typeof TEST_CASE_TYPES)[number];

export const TEST_CASE_PRIORITIES = ['Critical', 'High', 'Medium', 'Low'] as const;
export type TestCasePriority = (typeof TEST_CASE_PRIORITIES)[number];

export const TEST_CASE_STATUSES = ['Ready', 'Draft', 'Deprecated'] as const;
export type TestCaseStatus = (typeof TEST_CASE_STATUSES)[number];

export const TEST_CASE_RESULTS = ['Passed', 'Failed', 'Flaky', 'Not run'] as const;
export type TestCaseResult = (typeof TEST_CASE_RESULTS)[number];

export const TEST_CASE_BROWSERS = ['Chromium', 'Firefox', 'WebKit'] as const;
export type TestCaseBrowser = (typeof TEST_CASE_BROWSERS)[number];

export interface UiTestCaseStep {
  id: string;
  action: string;
  target: string;
  value: string;
  expected: string;
  enabled: boolean;
}

export interface KeyValuePair {
  key: string;
  value: string;
  enabled: boolean;
}

export interface ApiExpectation {
  id: string;
  text: string;
  actual: string;
}

export interface ApiExtraction {
  id: string;
  path: string;
  variable: string;
}

export interface ApiFormField {
  id: string;
  key: string;
  kind: 'text' | 'file';
  value: string;
  fileName?: string;
}

export interface ApiTestCaseStep {
  id: string;
  name: string;
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  url: string;
  params: KeyValuePair[];
  headers: KeyValuePair[];
  bodyType: 'json' | 'multipart' | 'none';
  body: string;
  formFields: ApiFormField[];
  expectations: ApiExpectation[];
  extractions: ApiExtraction[];
}

export interface TestCaseCodeFile {
  path: string;
  content: string;
}

export interface TestCaseCode {
  entry: string;
  files: TestCaseCodeFile[];
}

export interface TestCaseSettings {
  browsers: TestCaseBrowser[];
  viewport: string;
  timeoutMs: number;
  retries: number;
  continueOnFailure: boolean;
}

export interface TestCaseContract {
  id: string;
  key: string;
  name: string;
  description: string;
  type: TestCaseType;
  suiteId: string | null;
  priority: TestCasePriority;
  status: TestCaseStatus;
  tags: string[];
  owner: string;
  jiraKey: string;
  steps: UiTestCaseStep[];
  apiSteps: ApiTestCaseStep[];
  code: TestCaseCode;
  dataParameters: Record<string, string>[];
  preconditions: string[];
  settings: TestCaseSettings;
  lastResult: TestCaseResult;
  lastRunAt: string | null;
  durationMs: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTestCaseInput {
  key?: string;
  name: string;
  description?: string;
  type?: TestCaseType;
  suiteId?: string | null;
  priority?: TestCasePriority;
  status?: TestCaseStatus;
  tags?: string[];
  owner?: string;
  jiraKey?: string;
  steps?: UiTestCaseStep[];
  apiSteps?: ApiTestCaseStep[];
  code?: TestCaseCode;
  dataParameters?: Record<string, string>[];
  preconditions?: string[];
  settings?: Partial<TestCaseSettings>;
}

export type UpdateTestCaseInput = Partial<CreateTestCaseInput>;

export interface TestCaseListQuery {
  q?: string;
  type?: TestCaseType;
  suiteId?: string;
  status?: TestCaseStatus;
  priority?: TestCasePriority;
  tag?: string;
  owner?: string;
}
