import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import type { Browser, BrowserContext } from 'playwright';
import type { WorkerConfig } from '../config';
import { launchBrowser } from '../lib/browser';
import type { Logger } from '../lib/logger';
import { createWorkspace } from '../lib/workspace';
import {
  parsePlaywrightJob,
  type JobResult,
  type TestCaseDefinition,
  type TestResult,
} from '@qa/shared';
import { artifactKey, createArtifactStore, type ArtifactStore } from './artifacts';
import { executeTest } from './executor';
import { createJobResult, toErrorMessage } from './reporter';

export interface RunJobDeps {
  config: WorkerConfig;
  logger: Logger;
  signal?: AbortSignal;
  browserFactory?: (headless: boolean) => Promise<Browser>;
}

function withTimeout<T>(
  task: Promise<T>,
  timeoutMs: number,
  onTimeout: () => Promise<void>,
): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      void onTimeout().catch(() => undefined);
      reject(new Error(`Melebihi batas waktu ${timeoutMs}ms`));
    }, timeoutMs);

    task.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

function skipped(test: TestCaseDefinition, reason: string): TestResult {
  return {
    testCaseId: test.testCaseId,
    name: test.name,
    status: 'skipped',
    durationMs: 0,
    error: reason,
    artifacts: [],
  };
}

interface TestRunOptions {
  runId: string;
  workspaceDir: string;
  artifactStore: ArtifactStore | null;
}

function safeDirName(value: string): string {
  const cleaned = value.replace(/[^a-zA-Z0-9._-]/g, '-').slice(0, 80);
  return cleaned.length > 0 ? cleaned : 'test';
}

async function uploadFile(
  store: ArtifactStore,
  filePath: string,
  key: string,
  contentType: string,
): Promise<string> {
  return store.upload(filePath, key, contentType);
}

async function runOneTest(
  context: BrowserContext,
  test: TestCaseDefinition,
  baseUrl: string,
  timeoutMs: number,
  logger: Logger,
  options: TestRunOptions,
): Promise<TestResult> {
  const started = Date.now();
  const page = await context.newPage();
  const testDir = join(options.workspaceDir, safeDirName(test.testCaseId));
  let tracingStarted = false;
  let tracingStopped = false;

  try {
    if (options.artifactStore !== null) {
      await mkdir(testDir, { recursive: true });
      await context.tracing.start({ screenshots: true, snapshots: true });
      tracingStarted = true;
    }

    await withTimeout(
      executeTest(page, test, baseUrl, timeoutMs),
      timeoutMs,
      async () => undefined,
    );

    if (tracingStarted) {
      await context.tracing.stop();
      tracingStopped = true;
    }

    const durationMs = Date.now() - started;
    logger.info('test.passed', { testCaseId: test.testCaseId, durationMs });
    return {
      testCaseId: test.testCaseId,
      name: test.name,
      status: 'passed',
      durationMs,
      error: null,
      artifacts: [],
    };
  } catch (error) {
    const durationMs = Date.now() - started;
    const artifacts: string[] = [];
    let artifactError: string | null = null;

    if (options.artifactStore !== null) {
      const store = options.artifactStore;
      if (tracingStarted) {
        const tracePath = join(testDir, 'trace.zip');
        try {
          await context.tracing.stop({ path: tracePath });
          tracingStopped = true;
          artifacts.push(
            await uploadFile(
              store,
              tracePath,
              artifactKey(options.runId, test.testCaseId, 'trace.zip'),
              'application/zip',
            ),
          );
        } catch (traceError) {
          artifactError = toErrorMessage(traceError);
        }
      }

      if (!page.isClosed()) {
        const screenshotPath = join(testDir, 'screenshot.png');
        try {
          await page.screenshot({ path: screenshotPath, fullPage: true, timeout: 3_000 });
          artifacts.push(
            await uploadFile(
              store,
              screenshotPath,
              artifactKey(options.runId, test.testCaseId, 'screenshot.png'),
              'image/png',
            ),
          );
        } catch (screenshotError) {
          artifactError ??= toErrorMessage(screenshotError);
        }
      }
    }

    const errorMessage =
      artifactError === null
        ? toErrorMessage(error)
        : toErrorMessage(`${toErrorMessage(error)}; artefak: ${artifactError}`);

    logger.warn('test.failed', {
      testCaseId: test.testCaseId,
      durationMs,
      artifacts: artifacts.length,
    });
    return {
      testCaseId: test.testCaseId,
      name: test.name,
      status: 'failed',
      durationMs,
      error: errorMessage,
      artifacts,
    };
  } finally {
    if (tracingStarted && !tracingStopped) {
      await context.tracing.stop().catch(() => undefined);
    }
    if (!page.isClosed()) {
      await page.close().catch(() => undefined);
    }
  }
}

export async function runJob(rawJob: unknown, deps: RunJobDeps): Promise<JobResult> {
  const job = parsePlaywrightJob(rawJob);
  const startedAt = new Date();
  const deadline = Date.now() + Math.min(job.timeoutMs, deps.config.runTimeoutMs);
  const workspace = await createWorkspace(deps.config.workspaceRoot, job.runId);
  const artifactStore = createArtifactStore(deps.config.s3);
  const results: TestResult[] = [];
  let fatalError: unknown;

  deps.logger.info('job.start', {
    runId: job.runId,
    projectId: job.projectId,
    tests: job.tests.length,
  });

  let browser: Browser | undefined;
  try {
    browser = await (deps.browserFactory ?? launchBrowser)(deps.config.headless);
    const context = await browser.newContext({ baseURL: job.baseUrl });

    try {
      for (const test of job.tests) {
        if (deps.signal?.aborted) {
          results.push(skipped(test, 'Dibatalkan'));
          continue;
        }

        const remainingMs = deadline - Date.now();
        if (remainingMs <= 0) {
          results.push(skipped(test, 'Batas waktu run tercapai'));
          continue;
        }

        results.push(
          await runOneTest(
            context,
            test,
            job.baseUrl,
            Math.min(deps.config.testTimeoutMs, remainingMs),
            deps.logger,
            {
              runId: job.runId,
              workspaceDir: workspace.dir,
              artifactStore,
            },
          ),
        );
      }
    } finally {
      await context.close().catch(() => undefined);
    }
  } catch (error) {
    fatalError = error;
  } finally {
    artifactStore?.destroy();
    if (browser !== undefined) {
      await browser.close().catch(() => undefined);
    }
    await workspace.cleanup().catch((error: unknown) => {
      deps.logger.warn('workspace.cleanup_failed', { message: toErrorMessage(error) });
    });
  }

  if (fatalError !== undefined) {
    const message = toErrorMessage(fatalError);
    for (const test of job.tests.slice(results.length)) {
      results.push({
        testCaseId: test.testCaseId,
        name: test.name,
        status: 'failed',
        durationMs: 0,
        error: message,
        artifacts: [],
      });
    }
    deps.logger.error('job.failed', { runId: job.runId, message });
  }

  const result = createJobResult(job.runId, startedAt, results);
  deps.logger.info('job.finish', {
    runId: job.runId,
    status: result.status,
    tests: result.tests.length,
  });
  return result;
}
