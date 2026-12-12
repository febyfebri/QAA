import type { ApiExpectation, ApiExtraction, ApiFormField } from '../test-cases/test-case';

export const API_RUN_SCHEMA_VERSION = 1;
export const MAX_API_TESTS = 100;
export const MAX_API_STEPS = 100;

const MAX_ID_LENGTH = 100;
const MAX_NAME_LENGTH = 200;
const MAX_URL_LENGTH = 2_000;
const MAX_VALUE_LENGTH = 100_000;
const MAX_TIMEOUT_MS = 600_000;
const MIN_TIMEOUT_MS = 1_000;

export const API_METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as const;
export type ApiMethod = (typeof API_METHODS)[number];

export interface ApiKeyValue {
  key: string;
  value: string;
  enabled: boolean;
}

export interface ApiStepDefinition {
  name: string;
  method: ApiMethod;
  url: string;
  params: ApiKeyValue[];
  headers: ApiKeyValue[];
  bodyType: 'json' | 'multipart' | 'none';
  body: string;
  formFields: ApiFormField[];
  expectations: ApiExpectation[];
  extractions: ApiExtraction[];
}

export interface ApiTestCaseDefinition {
  testCaseId: string;
  name: string;
  steps: ApiStepDefinition[];
}

export interface ApiRunVariable {
  key: string;
  value: string;
}

export interface ApiRunJob {
  schemaVersion: typeof API_RUN_SCHEMA_VERSION;
  kind: 'api';
  runId: string;
  projectId: string;
  testCaseIds: string[];
  environment: { id: string; name: string };
  baseUrl: string;
  timeoutMs: number;
  variables: ApiRunVariable[];
  apiTests: ApiTestCaseDefinition[];
}

export class ApiRunJobValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ApiRunJobValidationError';
  }
}

function fail(path: string, message: string): never {
  throw new ApiRunJobValidationError(`${path}: ${message}`);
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

function readArray(record: Record<string, unknown>, key: string, path: string): unknown[] {
  const value = record[key];
  if (!Array.isArray(value)) {
    fail(`${path}.${key}`, 'harus berupa array');
  }
  return value;
}

function parseKeyValue(input: unknown, path: string): ApiKeyValue {
  if (!isRecord(input)) {
    fail(path, 'harus berupa object');
  }
  return {
    key: readString(input, 'key', path, MAX_ID_LENGTH, true),
    value: readString(input, 'value', path, MAX_VALUE_LENGTH, true),
    enabled: input.enabled !== false,
  };
}

function parseFormField(input: unknown, path: string): ApiFormField {
  if (!isRecord(input)) {
    fail(path, 'harus berupa object');
  }
  const kind = input.kind === 'file' ? 'file' : 'text';
  const key = readString(input, 'key', path, MAX_ID_LENGTH);
  return {
    id: typeof input.id === 'string' && input.id.length > 0 ? input.id : key,
    key,
    kind,
    value: readString(input, 'value', path, MAX_VALUE_LENGTH, true),
    ...(kind === 'file' && typeof input.fileName === 'string'
      ? { fileName: input.fileName.slice(0, MAX_NAME_LENGTH) }
      : {}),
  };
}

function parseExpectation(input: unknown, path: string): ApiExpectation {
  if (!isRecord(input)) {
    fail(path, 'harus berupa object');
  }
  return {
    id: readString(input, 'id', path, MAX_ID_LENGTH),
    text: readString(input, 'text', path, MAX_VALUE_LENGTH),
    actual: typeof input.actual === 'string' ? input.actual.slice(0, MAX_VALUE_LENGTH) : '',
  };
}

function parseExtraction(input: unknown, path: string): ApiExtraction {
  if (!isRecord(input)) {
    fail(path, 'harus berupa object');
  }
  return {
    id: readString(input, 'id', path, MAX_ID_LENGTH),
    path: readString(input, 'path', path, MAX_NAME_LENGTH),
    variable: readString(input, 'variable', path, MAX_ID_LENGTH),
  };
}

function parseStep(input: unknown, path: string): ApiStepDefinition {
  if (!isRecord(input)) {
    fail(path, 'step harus berupa object');
  }
  const method = input.method;
  if (typeof method !== 'string' || !API_METHODS.includes(method as ApiMethod)) {
    fail(`${path}.method`, `harus salah satu dari ${API_METHODS.join(', ')}`);
  }
  const bodyType = input.bodyType === 'json' || input.bodyType === 'multipart' ? input.bodyType : 'none';

  return {
    name: readString(input, 'name', path, MAX_NAME_LENGTH),
    method: method as ApiMethod,
    url: readString(input, 'url', path, MAX_URL_LENGTH),
    params: readArray(input, 'params', path).map((item, index) => parseKeyValue(item, `${path}.params[${index}]`)),
    headers: readArray(input, 'headers', path).map((item, index) => parseKeyValue(item, `${path}.headers[${index}]`)),
    bodyType,
    body: typeof input.body === 'string' ? input.body.slice(0, MAX_VALUE_LENGTH) : '',
    formFields: readArray(input, 'formFields', path).map((item, index) => parseFormField(item, `${path}.formFields[${index}]`)),
    expectations: readArray(input, 'expectations', path).map((item, index) => parseExpectation(item, `${path}.expectations[${index}]`)),
    extractions: readArray(input, 'extractions', path).map((item, index) => parseExtraction(item, `${path}.extractions[${index}]`)),
  };
}

function parseTestCase(input: unknown, path: string): ApiTestCaseDefinition {
  if (!isRecord(input)) {
    fail(path, 'test harus berupa object');
  }
  const steps = readArray(input, 'steps', path);
  if (steps.length === 0 || steps.length > MAX_API_STEPS) {
    fail(`${path}.steps`, `harus berisi 1 sampai ${MAX_API_STEPS} step`);
  }
  return {
    testCaseId: readString(input, 'testCaseId', path, MAX_ID_LENGTH),
    name: readString(input, 'name', path, MAX_NAME_LENGTH),
    steps: steps.map((step, index) => parseStep(step, `${path}.steps[${index}]`)),
  };
}

function parseTestCaseIds(input: unknown, path: string): string[] {
  if (!Array.isArray(input) || input.length === 0 || input.length > MAX_API_TESTS) {
    fail(path, `harus berisi 1 sampai ${MAX_API_TESTS} testCaseId`);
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

function parseVariables(input: unknown, path: string): ApiRunVariable[] {
  if (!Array.isArray(input)) {
    fail(path, 'harus berupa array');
  }
  const seen = new Set<string>();
  return input.map((item, index) => {
    const itemPath = `${path}[${index}]`;
    if (!isRecord(item)) {
      fail(itemPath, 'harus berupa object');
    }
    const key = readString(item, 'key', itemPath, MAX_ID_LENGTH);
    const normalized = key.toLowerCase();
    if (seen.has(normalized)) {
      fail(itemPath, `key duplikat: ${key}`);
    }
    seen.add(normalized);
    return { key, value: readString(item, 'value', itemPath, MAX_VALUE_LENGTH, true) };
  });
}

function readBaseUrl(record: Record<string, unknown>, path: string): string {
  const raw = readString(record, 'baseUrl', path, MAX_URL_LENGTH);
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

export function parseApiRunJob(input: unknown): ApiRunJob {
  if (!isRecord(input)) {
    fail('job', 'harus berupa object');
  }
  if (input.schemaVersion !== API_RUN_SCHEMA_VERSION) {
    fail('job.schemaVersion', `hanya mendukung versi ${API_RUN_SCHEMA_VERSION}`);
  }
  if (input.kind !== 'api') {
    fail('job.kind', 'harus "api"');
  }

  const testCaseIds = parseTestCaseIds(input.testCaseIds, 'job.testCaseIds');
  const apiTestsInput = readArray(input, 'apiTests', 'job');
  if (apiTestsInput.length === 0 || apiTestsInput.length > MAX_API_TESTS) {
    fail('job.apiTests', `harus berisi 1 sampai ${MAX_API_TESTS} test`);
  }
  const apiTests = apiTestsInput.map((test, index) => parseTestCase(test, `job.apiTests[${index}]`));
  const testIds = new Set(apiTests.map((test) => test.testCaseId));
  if (testIds.size !== apiTests.length) {
    fail('job.apiTests', 'testCaseId pada apiTests harus unik');
  }
  for (const testCaseId of testCaseIds) {
    if (!testIds.has(testCaseId)) {
      fail('job.apiTests', `testCaseIds tidak memiliki definisi test: ${testCaseId}`);
    }
  }

  const environment = input.environment;
  if (!isRecord(environment)) {
    fail('job.environment', 'harus berupa object');
  }

  return {
    schemaVersion: API_RUN_SCHEMA_VERSION,
    kind: 'api',
    runId: readString(input, 'runId', 'job', MAX_ID_LENGTH),
    projectId: readString(input, 'projectId', 'job', MAX_ID_LENGTH),
    testCaseIds,
    environment: {
      id: readString(environment, 'id', 'job.environment', MAX_ID_LENGTH),
      name: readString(environment, 'name', 'job.environment', MAX_NAME_LENGTH),
    },
    baseUrl: readBaseUrl(input, 'job'),
    timeoutMs: readTimeout(input, 'job'),
    variables: parseVariables(input.variables, 'job.variables'),
    apiTests,
  };
}
