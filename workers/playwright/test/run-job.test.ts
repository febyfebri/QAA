import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, test } from 'bun:test';
import { loadConfig, type WorkerConfig } from '../src/config';
import { launchBrowser } from '../src/lib/browser';
import { createLogger } from '../src/lib/logger';
import { runJob } from '../src/runner/run-job';

const HTML = `<!doctype html>
<html>
  <body>
    <h1>QA Automation</h1>
    <input id="name" />
    <select id="role"><option value="qa">QA</option><option value="dev">Dev</option></select>
    <button id="submit" type="button">Simpan</button>
    <p id="result">Halo QA</p>
    <ul id="items"><li>a</li><li>b</li></ul>
  </body>
</html>`;

function startServer(): ReturnType<typeof Bun.serve> {
  return Bun.serve({
    port: 0,
    async fetch(request) {
      const path = new URL(request.url).pathname;
      if (path === '/slow') {
        await Bun.sleep(3_000);
        return new Response('terlambat');
      }
      if (path === '/') {
        return new Response(HTML, {
          headers: { 'content-type': 'text/html; charset=utf-8' },
        });
      }
      return new Response('not found', { status: 404 });
    },
  });
}

function testConfig(workspaceRoot: string): WorkerConfig {
  return {
    headless: true,
    runTimeoutMs: 10_000,
    testTimeoutMs: 5_000,
    workspaceRoot,
    concurrency: 1,
    logLevel: 'error',
    s3: null,
    redisUrl: null,
    queueName: 'playwright-runs',
    databaseUrl: null,
  };
}

async function canLaunchBrowser(): Promise<boolean> {
  try {
    const browser = await launchBrowser(true);
    await browser.close();
    return true;
  } catch {
    return false;
  }
}

const browserReady = await canLaunchBrowser();
const s3 = loadConfig(process.env).s3;
const logger = createLogger('error', () => undefined);

describe('runJob', () => {
  test.skipIf(!browserReady)(
    'menjalankan fixture lokal, mengumpulkan hasil, dan membersihkan workspace',
    async () => {
      const server = startServer();
      const root = await mkdtemp(join(tmpdir(), 'worker-run-'));
      try {
        const result = await runJob(
          {
            schemaVersion: 1,
            runId: 'run-001',
            projectId: 'project-001',
            testCaseIds: ['tc-001'],
            environment: { name: 'Local' },
            baseUrl: `http://127.0.0.1:${server.port}`,
            timeoutMs: 10_000,
            tests: [
              {
                testCaseId: 'tc-001',
                name: 'Form tampil',
                steps: [
                  { action: 'navigate', url: '/' },
                  { action: 'assertVisible', selector: 'h1' },
                  { action: 'type', selector: '#name', value: 'QA' },
                  { action: 'select', selector: '#role', value: 'dev' },
                  { action: 'hover', selector: '#submit' },
                  { action: 'click', selector: '#submit' },
                  { action: 'waitFor', selector: '#result', state: 'visible' },
                  { action: 'assertText', selector: '#result', expected: 'Halo QA' },
                  { action: 'assertUrl', expected: '/' },
                  { action: 'assertCount', selector: '#items li', expected: 2 },
                ],
              },
            ],
          },
          { config: testConfig(root), logger },
        );

        expect(result.status).toBe('passed');
        expect(result.tests[0]?.status).toBe('passed');
        expect(result.tests[0]?.error).toBeNull();
        expect(await readdir(root)).toHaveLength(0);
      } finally {
        server.stop(true);
        await rm(root, { recursive: true, force: true });
      }
    },
    30_000,
  );

  test.skipIf(!browserReady)(
    'memblokir navigasi UI ke host di luar allowlist environment',
    async () => {
      const server = startServer();
      const root = await mkdtemp(join(tmpdir(), 'worker-blocked-'));
      try {
        const result = await runJob(
          {
            schemaVersion: 1,
            runId: 'run-blocked',
            projectId: 'project-001',
            testCaseIds: ['tc-blocked'],
            environment: { name: 'Local' },
            baseUrl: `http://127.0.0.1:${server.port}`,
            timeoutMs: 10_000,
            tests: [
              {
                testCaseId: 'tc-blocked',
                name: 'Navigasi terlarang',
                steps: [{ action: 'navigate', url: 'http://10.0.0.1' }],
              },
            ],
          },
          { config: testConfig(root), logger },
        );

        expect(result.status).toBe('failed');
        expect(result.tests[0]?.error).toContain('diblokir');
      } finally {
        server.stop(true);
        await rm(root, { recursive: true, force: true });
      }
    },
    30_000,
  );

  test.skipIf(!browserReady)(
    'menandai test gagal saat timeout dan tetap membersihkan workspace',
    async () => {
      const server = startServer();
      const root = await mkdtemp(join(tmpdir(), 'worker-timeout-'));
      try {
        const result = await runJob(
          {
            schemaVersion: 1,
            runId: 'run-timeout',
            projectId: 'project-001',
            testCaseIds: ['tc-slow'],
            environment: { name: 'Local' },
            baseUrl: `http://127.0.0.1:${server.port}`,
            timeoutMs: 5_000,
            tests: [
              {
                testCaseId: 'tc-slow',
                name: 'Halaman lambat',
                steps: [{ action: 'navigate', url: '/slow' }],
              },
            ],
          },
          {
            config: { ...testConfig(root), testTimeoutMs: 1_000 },
            logger,
          },
        );

        expect(result.status).toBe('failed');
        expect(result.tests[0]?.status).toBe('failed');
        expect(result.tests[0]?.error).not.toBeNull();
        expect(await readdir(root)).toHaveLength(0);
      } finally {
        server.stop(true);
        await rm(root, { recursive: true, force: true });
      }
    },
    30_000,
  );

  test.skipIf(!browserReady || s3 === null)(
    'mengunggah screenshot dan trace saat test gagal',
    async () => {
      if (s3 === null) {
        return;
      }

      const server = startServer();
      const root = await mkdtemp(join(tmpdir(), 'worker-artifacts-'));
      try {
        const result = await runJob(
          {
            schemaVersion: 1,
            runId: 'run-artifacts',
            projectId: 'project-001',
            testCaseIds: ['tc-fail'],
            environment: { name: 'Local' },
            baseUrl: `http://127.0.0.1:${server.port}`,
            timeoutMs: 10_000,
            tests: [
              {
                testCaseId: 'tc-fail',
                name: 'Assertion gagal',
                steps: [
                  { action: 'navigate', url: '/' },
                  { action: 'assertText', selector: 'h1', expected: 'Tidak ada' },
                ],
              },
            ],
          },
          { config: { ...testConfig(root), s3 }, logger },
        );

        expect(result.status).toBe('failed');
        expect(result.tests[0]?.artifacts).toContain('runs/run-artifacts/tc-fail/screenshot.png');
        expect(result.tests[0]?.artifacts).toContain('runs/run-artifacts/tc-fail/trace.zip');
        expect(await readdir(root)).toHaveLength(0);
      } finally {
        server.stop(true);
        await rm(root, { recursive: true, force: true });
      }
    },
    30_000,
  );
});
