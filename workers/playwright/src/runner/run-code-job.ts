import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import type { CodeRunJob, TestResult } from '@qa/shared';
import type { Logger } from '../lib/logger';
import { createWorkspace } from '../lib/workspace';
import { runSandboxed } from '../sandbox/run-process';
import { resolveWorkspacePath } from '../sandbox/workspace-path';

export interface CodeRunDeps {
  logger: Logger;
  workspaceRoot: string;
  signal?: AbortSignal;
  secretVariables?: { key: string; value: string }[];
}

interface HarnessResult {
  status: 'passed' | 'failed';
  durationMs: number;
  error: string | null;
}

const HARNESS = `import { chromium } from 'playwright';
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const entry = process.env.CODE_ENTRY;
const resultFile = process.env.CODE_RESULT_FILE;
const started = Date.now();
let result;

try {
  if (!entry || !resultFile) {
    throw new Error('CODE_ENTRY dan CODE_RESULT_FILE wajib diisi');
  }
  const module = await import(pathToFileURL(entry).href);
  const run = module.default ?? module.run;
  if (typeof run !== 'function') {
    throw new Error('Entry harus mengekspor default function atau run()');
  }

  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext({ baseURL: process.env.BASE_URL });
    const page = await context.newPage();
    await run({ page, context, request: context.request, env: process.env });
  } finally {
    await browser.close();
  }
  result = { status: 'passed', durationMs: Date.now() - started, error: null };
} catch (error) {
  result = {
    status: 'failed',
    durationMs: Date.now() - started,
    error: error instanceof Error ? error.name + ': ' + error.message : String(error),
  };
}

writeFileSync(resultFile, JSON.stringify(result));
`;

const MAX_ERROR_LENGTH = 800;

function sanitizeError(error: string): string {
  const singleLine = error.replace(/\s+/g, ' ').trim();
  return singleLine.length > MAX_ERROR_LENGTH
    ? `${singleLine.slice(0, MAX_ERROR_LENGTH)}...`
    : singleLine;
}

function variableEnvKey(key: string): string {
  return `QAA_VAR_${key.replace(/[^a-zA-Z0-9_]/g, '_').toUpperCase()}`;
}

function toResult(job: CodeRunJob, harness: HarnessResult): TestResult {
  return {
    testCaseId: job.testCaseIds[0]!,
    name: `Code run · ${job.entry}`,
    status: harness.status,
    durationMs: harness.durationMs,
    error: harness.error === null ? null : sanitizeError(harness.error),
    artifacts: [],
  };
}

export async function runCodeJob(job: CodeRunJob, deps: CodeRunDeps): Promise<TestResult> {
  const workspace = await createWorkspace(deps.workspaceRoot, job.runId);

  try {
    for (const file of job.files) {
      const target = resolveWorkspacePath(workspace.dir, file.path);
      await mkdir(dirname(target), { recursive: true });
      await writeFile(target, file.content, 'utf8');
    }

    const harnessPath = join(workspace.dir, '__qaa_harness.ts');
    const resultFile = join(workspace.dir, '__qaa_result.json');
    await writeFile(harnessPath, HARNESS, 'utf8');

    const variables = [...job.variables, ...(deps.secretVariables ?? [])];
    const nodePath = [
      process.env.NODE_PATH,
      join(process.cwd(), 'node_modules'),
      join(process.cwd(), '..', '..', 'node_modules'),
    ].filter((item): item is string => Boolean(item)).join(':');
    const env: Record<string, string | undefined> = {
      PATH: process.env.PATH,
      NODE_PATH: nodePath,
      TMPDIR: '/tmp',
      BUN_TMPDIR: '/tmp',
      BUN_INSTALL: '/tmp/bun-install',
      PLAYWRIGHT_BROWSERS_PATH:
        process.env.PLAYWRIGHT_BROWSERS_PATH ?? join(homedir(), '.cache', 'ms-playwright'),
      BASE_URL: job.baseUrl,
      CODE_ENTRY: resolveWorkspacePath(workspace.dir, job.entry),
      CODE_RESULT_FILE: resultFile,
    };
    const variableKeys = variables.map((variable) => {
      const envKey = variableEnvKey(variable.key);
      env[envKey] = variable.value;
      return envKey;
    });

    const sandbox = await runSandboxed([process.execPath, harnessPath], {
      cwd: workspace.dir,
      env,
      envAllowlist: [
        'PATH', 'NODE_PATH', 'TMPDIR', 'BUN_TMPDIR', 'BUN_INSTALL', 'PLAYWRIGHT_BROWSERS_PATH',
        'BASE_URL', 'CODE_ENTRY', 'CODE_RESULT_FILE', ...variableKeys,
      ],
      limits: {
        timeoutMs: job.timeoutMs,
        maxOutputBytes: 100_000,
        // Chromium butuh banyak proses/memori; batas luar dipegang container worker.
        maxMemoryBytes: undefined,
        maxProcesses: undefined,
      },
      signal: deps.signal,
    });

    let harness: HarnessResult | null = null;
    try {
      harness = JSON.parse(await readFile(resultFile, 'utf8')) as HarnessResult;
    } catch {
      harness = null;
    }

    if (harness === null) {
      const reason = sandbox.timedOut
        ? `Melebihi batas waktu ${job.timeoutMs}ms`
        : `Proses berhenti tanpa hasil (exit ${sandbox.exitCode ?? 'null'})`;
      const output = sanitizeError(sandbox.stderr || sandbox.stdout || '');
      const error = output.length > 0 ? `${reason}: ${output}` : reason;
      deps.logger.warn('code.failed', { runId: job.runId, reason });
      return {
        testCaseId: job.testCaseIds[0]!,
        name: `Code run · ${job.entry}`,
        status: 'failed',
        durationMs: sandbox.durationMs,
        error,
        artifacts: [],
      };
    }

    const result = toResult(job, harness);
    deps.logger.info('code.finished', {
      runId: job.runId,
      status: result.status,
      durationMs: result.durationMs,
    });
    return result;
  } finally {
    await workspace.cleanup();
  }
}
