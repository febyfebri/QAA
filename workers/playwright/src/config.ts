import { tmpdir } from 'node:os';
import { join } from 'node:path';

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export interface S3Config {
  endpoint: string;
  region: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucket: string;
  forcePathStyle: boolean;
}

export interface WorkerConfig {
  headless: boolean;
  runTimeoutMs: number;
  testTimeoutMs: number;
  workspaceRoot: string;
  concurrency: number;
  logLevel: LogLevel;
  s3: S3Config | null;
  redisUrl: string | null;
  queueName: string;
  databaseUrl: string | null;
}

export class ConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ConfigError';
  }
}

function readInteger(
  env: Record<string, string | undefined>,
  key: string,
  fallback: number,
  min: number,
  max: number,
): number {
  const raw = env[key];
  if (raw === undefined || raw.trim() === '') {
    return fallback;
  }
  if (!/^\d+$/.test(raw.trim())) {
    throw new ConfigError(`${key} harus bilangan bulat`);
  }
  const value = Number(raw);
  if (value < min || value > max) {
    throw new ConfigError(`${key} harus antara ${min} dan ${max}`);
  }
  return value;
}

function readBoolean(
  env: Record<string, string | undefined>,
  key: string,
  fallback: boolean,
): boolean {
  const raw = env[key]?.trim().toLowerCase();
  if (raw === undefined || raw === '') {
    return fallback;
  }
  if (raw === 'true' || raw === '1') {
    return true;
  }
  if (raw === 'false' || raw === '0') {
    return false;
  }
  throw new ConfigError(`${key} harus true/false atau 1/0`);
}

function readOptionalUrl(
  env: Record<string, string | undefined>,
  key: string,
  protocols: string[],
): string | null {
  const raw = env[key]?.trim();
  if (raw === undefined || raw === '') {
    return null;
  }

  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new ConfigError(`${key} harus URL yang valid`);
  }
  if (!protocols.includes(url.protocol)) {
    throw new ConfigError(`${key} harus memakai protokol ${protocols.join(' atau ')}`);
  }
  return raw;
}

function readS3Config(env: Record<string, string | undefined>): S3Config | null {
  const endpoint = env.S3_ENDPOINT?.trim();
  const accessKeyId = env.S3_ACCESS_KEY_ID?.trim();
  const secretAccessKey = env.S3_SECRET_ACCESS_KEY?.trim();
  const bucket = env.S3_BUCKET?.trim();
  const values = [endpoint, accessKeyId, secretAccessKey, bucket];

  if (values.every((value) => value === undefined || value === '')) {
    return null;
  }
  if (!endpoint || !accessKeyId || !secretAccessKey || !bucket) {
    throw new ConfigError(
      'S3_ENDPOINT, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY, dan S3_BUCKET harus diisi bersama',
    );
  }

  let url: URL;
  try {
    url = new URL(endpoint);
  } catch {
    throw new ConfigError('S3_ENDPOINT harus URL yang valid');
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new ConfigError('S3_ENDPOINT hanya mendukung http atau https');
  }

  return {
    endpoint: url.toString(),
    region: env.S3_REGION?.trim() || 'us-east-1',
    accessKeyId,
    secretAccessKey,
    bucket,
    forcePathStyle: readBoolean(env, 'S3_FORCE_PATH_STYLE', true),
  };
}

function readLogLevel(
  env: Record<string, string | undefined>,
  fallback: LogLevel,
): LogLevel {
  const raw = env.LOG_LEVEL?.trim().toLowerCase();
  if (raw === undefined || raw === '') {
    return fallback;
  }
  if (raw === 'debug' || raw === 'info' || raw === 'warn' || raw === 'error') {
    return raw;
  }
  throw new ConfigError('LOG_LEVEL harus debug, info, warn, atau error');
}

export function loadConfig(
  env: Record<string, string | undefined> = process.env,
): WorkerConfig {
  return {
    headless: readBoolean(env, 'PLAYWRIGHT_HEADLESS', true),
    runTimeoutMs: readInteger(env, 'RUN_TIMEOUT_MS', 120_000, 1_000, 600_000),
    testTimeoutMs: readInteger(env, 'TEST_TIMEOUT_MS', 30_000, 1_000, 600_000),
    workspaceRoot: env.WORKSPACE_ROOT?.trim() || join(tmpdir(), 'qa-playwright-worker'),
    concurrency: readInteger(env, 'WORKER_CONCURRENCY', 1, 1, 32),
    logLevel: readLogLevel(env, 'info'),
    s3: readS3Config(env),
    redisUrl: readOptionalUrl(env, 'REDIS_URL', ['redis:', 'rediss:']),
    queueName: env.QUEUE_NAME?.trim() || 'playwright-runs',
    databaseUrl: readOptionalUrl(env, 'DATABASE_URL', ['postgres:', 'postgresql:']),
  };
}
