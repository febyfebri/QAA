export const CODE_RUN_SCHEMA_VERSION = 1;
export const MAX_CODE_FILES = 20;
export const MAX_CODE_FILE_BYTES = 200_000;

const MAX_ID_LENGTH = 100;
const MAX_NAME_LENGTH = 200;
const MAX_PATH_LENGTH = 200;
const MAX_URL_LENGTH = 2_000;
const MAX_VALUE_LENGTH = 10_000;
const MAX_TIMEOUT_MS = 600_000;
const MIN_TIMEOUT_MS = 1_000;

export interface CodeFile {
  path: string;
  content: string;
}

export interface CodeRunVariable {
  key: string;
  value: string;
}

export interface CodeRunJob {
  schemaVersion: typeof CODE_RUN_SCHEMA_VERSION;
  kind: 'code';
  runId: string;
  projectId: string;
  testCaseIds: string[];
  environment: { id: string; name: string };
  baseUrl: string;
  timeoutMs: number;
  variables: CodeRunVariable[];
  entry: string;
  files: CodeFile[];
}

export class CodeRunJobValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CodeRunJobValidationError';
  }
}

function fail(path: string, message: string): never {
  throw new CodeRunJobValidationError(`${path}: ${message}`);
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

function parseRelativePath(input: unknown, path: string): string {
  if (typeof input !== 'string') {
    fail(path, 'harus berupa string');
  }
  if (input.length === 0 || input.length > MAX_PATH_LENGTH) {
    fail(path, `harus 1 sampai ${MAX_PATH_LENGTH} karakter`);
  }
  if (input.includes('\0')) {
    fail(path, 'mengandung karakter tidak valid');
  }
  if (input.startsWith('/') || input.startsWith('\\') || /^[a-zA-Z]:[\\/]/.test(input)) {
    fail(path, 'harus path relatif');
  }

  const segments = input.split(/[\\/]/).filter((segment) => segment !== '' && segment !== '.');
  if (segments.length === 0) {
    fail(path, 'tidak boleh kosong');
  }
  if (segments.includes('..')) {
    fail(path, 'tidak boleh mengandung ".."');
  }
  return segments.join('/');
}

function parseTestCaseIds(input: unknown, path: string): string[] {
  if (!Array.isArray(input)) {
    fail(path, 'harus berupa array');
  }
  if (input.length !== 1) {
    fail(path, 'code mode saat ini hanya mendukung satu test case per run');
  }
  const ids: string[] = [];
  for (const [index, value] of input.entries()) {
    if (typeof value !== 'string' || value.trim().length === 0) {
      fail(`${path}[${index}]`, 'harus string yang tidak kosong');
    }
    if (value.length > MAX_ID_LENGTH) {
      fail(`${path}[${index}]`, `maksimal ${MAX_ID_LENGTH} karakter`);
    }
    ids.push(value);
  }
  return ids;
}

function parseVariables(input: unknown, path: string): CodeRunVariable[] {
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

function parseFiles(input: unknown, path: string): CodeFile[] {
  if (!Array.isArray(input) || input.length === 0 || input.length > MAX_CODE_FILES) {
    fail(path, `harus berisi 1 sampai ${MAX_CODE_FILES} file`);
  }

  const seen = new Set<string>();
  return input.map((item, index) => {
    const itemPath = `${path}[${index}]`;
    if (!isRecord(item)) {
      fail(itemPath, 'harus berupa object');
    }
    const filePath = parseRelativePath(item.path, `${itemPath}.path`);
    if (seen.has(filePath)) {
      fail(`${itemPath}.path`, `path duplikat: ${filePath}`);
    }
    seen.add(filePath);
    const content = readString(item, 'content', itemPath, MAX_CODE_FILE_BYTES, true);
    return { path: filePath, content };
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

export function parseCodeRunJob(input: unknown): CodeRunJob {
  if (!isRecord(input)) {
    fail('job', 'harus berupa object');
  }
  if (input.schemaVersion !== CODE_RUN_SCHEMA_VERSION) {
    fail('job.schemaVersion', `hanya mendukung versi ${CODE_RUN_SCHEMA_VERSION}`);
  }
  if (input.kind !== 'code') {
    fail('job.kind', 'harus "code"');
  }

  const files = parseFiles(input.files, 'job.files');
  const entry = parseRelativePath(input.entry, 'job.entry');
  if (!files.some((file) => file.path === entry)) {
    fail('job.entry', `entry ${entry} tidak ada di daftar files`);
  }
  if (!/\.(?:ts|js|mjs)$/.test(entry)) {
    fail('job.entry', 'entry harus berekstensi .ts, .js, atau .mjs');
  }

  const environment = input.environment;
  if (!isRecord(environment)) {
    fail('job.environment', 'harus berupa object');
  }

  return {
    schemaVersion: CODE_RUN_SCHEMA_VERSION,
    kind: 'code',
    runId: readString(input, 'runId', 'job', MAX_ID_LENGTH),
    projectId: readString(input, 'projectId', 'job', MAX_ID_LENGTH),
    testCaseIds: parseTestCaseIds(input.testCaseIds, 'job.testCaseIds'),
    environment: {
      id: readString(environment, 'id', 'job.environment', MAX_ID_LENGTH),
      name: readString(environment, 'name', 'job.environment', MAX_NAME_LENGTH),
    },
    baseUrl: readBaseUrl(input, 'job'),
    timeoutMs: readTimeout(input, 'job'),
    variables: parseVariables(input.variables, 'job.variables'),
    entry,
    files,
  };
}
