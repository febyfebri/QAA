import { describe, expect, test } from 'bun:test';
import { ConfigError, loadConfig } from '../src/config';

describe('loadConfig', () => {
  test('memakai default yang aman', () => {
    const config = loadConfig({});

    expect(config.headless).toBe(true);
    expect(config.runTimeoutMs).toBe(120_000);
    expect(config.testTimeoutMs).toBe(30_000);
    expect(config.concurrency).toBe(1);
    expect(config.logLevel).toBe('info');
    expect(config.s3).toBeNull();
    expect(config.workspaceRoot.endsWith('qa-playwright-worker')).toBe(true);
  });

  test('membaca nilai dari env', () => {
    const config = loadConfig({
      PLAYWRIGHT_HEADLESS: 'false',
      RUN_TIMEOUT_MS: '10000',
      TEST_TIMEOUT_MS: '2000',
      WORKSPACE_ROOT: '/tmp/custom-worker',
      WORKER_CONCURRENCY: '4',
      LOG_LEVEL: 'debug',
      S3_ENDPOINT: 'http://127.0.0.1:9000',
      S3_REGION: 'us-east-1',
      S3_ACCESS_KEY_ID: 'minioadmin',
      S3_SECRET_ACCESS_KEY: 'minioadmin',
      S3_BUCKET: 'qa-artifacts',
      S3_FORCE_PATH_STYLE: 'true',
    });

    expect(config.headless).toBe(false);
    expect(config.runTimeoutMs).toBe(10_000);
    expect(config.testTimeoutMs).toBe(2_000);
    expect(config.workspaceRoot).toBe('/tmp/custom-worker');
    expect(config.concurrency).toBe(4);
    expect(config.logLevel).toBe('debug');
    expect(config.s3).toEqual({
      endpoint: 'http://127.0.0.1:9000/',
      region: 'us-east-1',
      accessKeyId: 'minioadmin',
      secretAccessKey: 'minioadmin',
      bucket: 'qa-artifacts',
      forcePathStyle: true,
    });
  });

  test('menolak nilai yang tidak valid', () => {
    expect(() => loadConfig({ RUN_TIMEOUT_MS: 'abc' })).toThrow(ConfigError);
    expect(() => loadConfig({ TEST_TIMEOUT_MS: '10' })).toThrow(ConfigError);
    expect(() => loadConfig({ PLAYWRIGHT_HEADLESS: 'yes' })).toThrow(ConfigError);
    expect(() => loadConfig({ LOG_LEVEL: 'verbose' })).toThrow(ConfigError);
    expect(() => loadConfig({ S3_ENDPOINT: 'http://127.0.0.1:9000' })).toThrow(ConfigError);
    expect(() =>
      loadConfig({
        S3_ENDPOINT: 'file:///tmp',
        S3_ACCESS_KEY_ID: 'a',
        S3_SECRET_ACCESS_KEY: 'b',
        S3_BUCKET: 'bucket',
      }),
    ).toThrow(ConfigError);
  });
});
