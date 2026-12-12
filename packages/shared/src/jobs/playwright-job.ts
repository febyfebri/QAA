export const SUPPORTED_SCHEMA_VERSION = 1;
export const MAX_TESTS = 100;
export const MAX_STEPS = 100;

const MAX_ID_LENGTH = 100;
const MAX_NAME_LENGTH = 200;
const MAX_SELECTOR_LENGTH = 2_000;
const MAX_VALUE_LENGTH = 10_000;
const MAX_TIMEOUT_MS = 600_000;
const MIN_TIMEOUT_MS = 1_000;

export type StepAction = 'navigate' | 'click' | 'type' | 'assertText' | 'assertVisible';

export type WaitForState = 'visible' | 'hidden' | 'attached';

export type TestStep =
  | { action: 'navigate'; url: string }
  | { action: 'click'; selector: string }
  | { action: 'type'; selector: string; value: string }
  | { action: 'select'; selector: string; value: string }
  | { action: 'hover'; selector: string }
  | { action: 'waitFor'; selector: string; state: WaitForState }
  | { action: 'assertText'; selector: string; expected: string }
  | { action: 'assertVisible'; selector: string }
  | { action: 'assertUrl'; expected: string }
  | { action: 'assertCount'; selector: string; expected: number };

export interface TestCaseDefinition {
  testCaseId: string;
  name: string;
  steps: TestStep[];
}

export interface JobEnvironment {
  name: string;
}

export interface PlaywrightJob {
  schemaVersion: typeof SUPPORTED_SCHEMA_VERSION;
  runId: string;
  projectId: string;
  testCaseIds: string[];
  environment: JobEnvironment;
  baseUrl: string;
  timeoutMs: number;
  tests: TestCaseDefinition[];
}

export class JobValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'JobValidationError';
  }
}

function fail(path: string, message: string): never {
  throw new JobValidationError(`${path}: ${message}`);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readString(
  record: Record<string, unknown>,
  key: string,
  path: string,
  maxLength: number,
  allowEmpty = false,
): string {
  const value = record[key];
  if (typeof value !== 'string') {
    fail(`${path}.${key}`, 'harus berupa string');
  }
  if (!allowEmpty && value.trim().length === 0) {
    fail(`${path}.${key}`, 'tidak boleh kosong');
  }
  if (value.length > maxLength) {
    fail(`${path}.${key}`, `maksimal ${maxLength} karakter`);
  }
  return value;
}

function readBaseUrl(record: Record<string, unknown>, path: string): string {
  const raw = readString(record, 'baseUrl', path, 2_000);
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    fail(`${path}.baseUrl`, 'harus URL yang valid');
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    fail(`${path}.baseUrl`, 'hanya mendukung http atau https');
  }
  if (url.username.length > 0 || url.password.length > 0) {
    fail(`${path}.baseUrl`, 'tidak boleh berisi kredensial');
  }
  return url.toString();
}

function readTimeout(record: Record<string, unknown>, path: string): number {
  const value = record.timeoutMs;
  if (typeof value !== 'number' || !Number.isInteger(value)) {
    fail(`${path}.timeoutMs`, 'harus bilangan bulat');
  }
  if (value < MIN_TIMEOUT_MS || value > MAX_TIMEOUT_MS) {
    fail(`${path}.timeoutMs`, `harus antara ${MIN_TIMEOUT_MS} dan ${MAX_TIMEOUT_MS}`);
  }
  return value;
}

function readArray(record: Record<string, unknown>, key: string, path: string): unknown[] {
  const value = record[key];
  if (!Array.isArray(value)) {
    fail(`${path}.${key}`, 'harus berupa array');
  }
  return value;
}

function parseStep(input: unknown, path: string): TestStep {
  if (!isRecord(input)) {
    fail(path, 'step harus berupa object');
  }

  const action = input.action;
  switch (action) {
    case 'navigate':
      return { action, url: readString(input, 'url', path, MAX_SELECTOR_LENGTH) };
    case 'click':
    case 'assertVisible':
      return { action, selector: readString(input, 'selector', path, MAX_SELECTOR_LENGTH) };
    case 'hover':
      return { action, selector: readString(input, 'selector', path, MAX_SELECTOR_LENGTH) };
    case 'select':
      return {
        action,
        selector: readString(input, 'selector', path, MAX_SELECTOR_LENGTH),
        value: readString(input, 'value', path, MAX_VALUE_LENGTH, true),
      };
    case 'waitFor': {
      const state = input.state;
      if (state !== 'visible' && state !== 'hidden' && state !== 'attached') {
        fail(`${path}.state`, 'harus visible, hidden, atau attached');
      }
      return {
        action,
        selector: readString(input, 'selector', path, MAX_SELECTOR_LENGTH),
        state,
      };
    }
    case 'assertUrl':
      return { action, expected: readString(input, 'expected', path, MAX_VALUE_LENGTH) };
    case 'assertCount': {
      const expected = input.expected;
      if (typeof expected !== 'number' || !Number.isInteger(expected) || expected < 0) {
        fail(`${path}.expected`, 'harus bilangan bulat >= 0');
      }
      return {
        action,
        selector: readString(input, 'selector', path, MAX_SELECTOR_LENGTH),
        expected,
      };
    }
    case 'type':
      return {
        action,
        selector: readString(input, 'selector', path, MAX_SELECTOR_LENGTH),
        value: readString(input, 'value', path, MAX_VALUE_LENGTH, true),
      };
    case 'assertText':
      return {
        action,
        selector: readString(input, 'selector', path, MAX_SELECTOR_LENGTH),
        expected: readString(input, 'expected', path, MAX_VALUE_LENGTH, true),
      };
    default:
      fail(`${path}.action`, 'step tidak dikenal');
  }
}

function parseTestCase(input: unknown, path: string): TestCaseDefinition {
  if (!isRecord(input)) {
    fail(path, 'test harus berupa object');
  }

  const stepsInput = readArray(input, 'steps', path);
  if (stepsInput.length === 0 || stepsInput.length > MAX_STEPS) {
    fail(`${path}.steps`, `harus berisi 1 sampai ${MAX_STEPS} step`);
  }

  return {
    testCaseId: readString(input, 'testCaseId', path, MAX_ID_LENGTH),
    name: readString(input, 'name', path, MAX_NAME_LENGTH),
    steps: stepsInput.map((step, index) => parseStep(step, `${path}.steps[${index}]`)),
  };
}

function parseEnvironment(input: unknown, path: string): JobEnvironment {
  if (!isRecord(input)) {
    fail(path, 'environment harus berupa object');
  }
  return {
    name: readString(input, 'name', path, MAX_NAME_LENGTH),
  };
}

function parseTestCaseIds(input: unknown, path: string): string[] {
  if (!Array.isArray(input) || input.length === 0 || input.length > MAX_TESTS) {
    fail(path, `harus berisi 1 sampai ${MAX_TESTS} testCaseId`);
  }

  const ids: string[] = [];
  const seen = new Set<string>();
  for (const [index, value] of input.entries()) {
    if (typeof value !== 'string' || value.trim().length === 0) {
      fail(`${path}[${index}]`, 'harus string yang tidak kosong');
    }
    if (value.length > MAX_ID_LENGTH) {
      fail(`${path}[${index}]`, `maksimal ${MAX_ID_LENGTH} karakter`);
    }
    if (seen.has(value)) {
      fail(`${path}[${index}]`, `testCaseId duplikat: ${value}`);
    }
    seen.add(value);
    ids.push(value);
  }
  return ids;
}

export function parsePlaywrightJob(input: unknown): PlaywrightJob {
  if (!isRecord(input)) {
    fail('job', 'harus berupa object');
  }

  if (input.schemaVersion !== SUPPORTED_SCHEMA_VERSION) {
    fail('job.schemaVersion', `hanya mendukung versi ${SUPPORTED_SCHEMA_VERSION}`);
  }

  const testsInput = readArray(input, 'tests', 'job');
  if (testsInput.length === 0 || testsInput.length > MAX_TESTS) {
    fail('job.tests', `harus berisi 1 sampai ${MAX_TESTS} test`);
  }

  const tests = testsInput.map((test, index) => parseTestCase(test, `job.tests[${index}]`));
  const testCaseIds = parseTestCaseIds(input.testCaseIds, 'job.testCaseIds');
  const testIds = new Set(tests.map((test) => test.testCaseId));

  if (testIds.size !== tests.length) {
    fail('job.tests', 'testCaseId pada tests harus unik');
  }
  for (const testCaseId of testCaseIds) {
    if (!testIds.has(testCaseId)) {
      fail('job.tests', `testCaseIds tidak memiliki definisi test: ${testCaseId}`);
    }
  }
  for (const testCaseId of testIds) {
    if (!testCaseIds.includes(testCaseId)) {
      fail('job.testCaseIds', `test tidak terdaftar di testCaseIds: ${testCaseId}`);
    }
  }

  return {
    schemaVersion: SUPPORTED_SCHEMA_VERSION,
    runId: readString(input, 'runId', 'job', MAX_ID_LENGTH),
    projectId: readString(input, 'projectId', 'job', MAX_ID_LENGTH),
    testCaseIds,
    environment: parseEnvironment(input.environment, 'job.environment'),
    baseUrl: readBaseUrl(input, 'job'),
    timeoutMs: readTimeout(input, 'job'),
    tests,
  };
}
