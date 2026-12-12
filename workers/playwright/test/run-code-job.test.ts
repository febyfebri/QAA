import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, test } from 'bun:test';
import type { CodeRunJob } from '@qa/shared';
import { launchBrowser } from '../src/lib/browser';
import { createLogger } from '../src/lib/logger';
import { runCodeJob } from '../src/runner/run-code-job';

const HTML = `<!doctype html>
<html><body><h1>QA Code</h1></body></html>`;

function startServer(): ReturnType<typeof Bun.serve> {
  return Bun.serve({
    port: 0,
    fetch() {
      return new Response(HTML, { headers: { 'content-type': 'text/html; charset=utf-8' } });
    },
  });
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
const logger = createLogger('error', () => undefined);

function makeJob(overrides: Partial<CodeRunJob>, baseUrl: string): CodeRunJob {
  return {
    schemaVersion: 1,
    kind: 'code',
    runId: 'run-code-test',
    projectId: 'acme-storefront',
    testCaseIds: ['case-1'],
    environment: { id: 'env-1', name: 'Local' },
    baseUrl,
    timeoutMs: 20_000,
    variables: [],
    entry: 'entry.ts',
    files: [],
    ...overrides,
  };
}

describe('runCodeJob', () => {
  test.skipIf(!browserReady)('menjalankan kode user dan membersihkan workspace', async () => {
    const server = startServer();
    const root = await mkdtemp(join(tmpdir(), 'code-run-'));
    try {
      const result = await runCodeJob(
        makeJob(
          {
            files: [
              {
                path: 'entry.ts',
                content: `export default async ({ page }: any) => {
  await page.goto('/');
  const title = await page.locator('h1').textContent();
  if (title !== 'QA Code') throw new Error('judul tidak sesuai: ' + title);
};`,
              },
            ],
          },
          `http://127.0.0.1:${server.port}`,
        ),
        { logger, workspaceRoot: root },
      );

      expect(result.status).toBe('passed');
      expect(result.error).toBeNull();
      expect(await readdir(root)).toHaveLength(0);
    } finally {
      server.stop(true);
      await rm(root, { recursive: true, force: true });
    }
  }, 30_000);

  test.skipIf(!browserReady)('menandai gagal saat kode melempar error', async () => {
    const server = startServer();
    const root = await mkdtemp(join(tmpdir(), 'code-run-'));
    try {
      const result = await runCodeJob(
        makeJob(
          {
            files: [
              { path: 'entry.ts', content: `export default async () => { throw new Error('boom'); };` },
            ],
          },
          `http://127.0.0.1:${server.port}`,
        ),
        { logger, workspaceRoot: root },
      );

      expect(result.status).toBe('failed');
      expect(result.error).toContain('boom');
      expect(await readdir(root)).toHaveLength(0);
    } finally {
      server.stop(true);
      await rm(root, { recursive: true, force: true });
    }
  }, 30_000);

  test('menolak file yang keluar dari workspace', async () => {
    const root = await mkdtemp(join(tmpdir(), 'code-run-'));
    try {
      await expect(
        runCodeJob(
          makeJob(
            {
              files: [{ path: '../escape.ts', content: 'export default async () => {};' }],
              entry: '../escape.ts',
            },
            'http://127.0.0.1:3000',
          ),
          { logger, workspaceRoot: root },
        ),
      ).rejects.toThrow('keluar dari workspace');
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });
});
