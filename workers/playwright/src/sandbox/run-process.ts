import { spawn, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';

const PRLIMIT_BINARY = '/usr/bin/prlimit';
const BWRAP_BINARY = '/usr/bin/bwrap';

let bubblewrapUsable: boolean | null = null;

export interface SandboxLimits {
  timeoutMs: number;
  maxOutputBytes: number;
  maxMemoryBytes?: number;
  maxProcesses?: number;
}

export const DEFAULT_SANDBOX_LIMITS: SandboxLimits = {
  timeoutMs: 60_000,
  maxOutputBytes: 1_000_000,
  maxMemoryBytes: 1_024 * 1_024 * 1_024,
  maxProcesses: 128,
};

export interface SandboxOptions {
  cwd: string;
  isolateFilesystem?: boolean;
  env: Record<string, string | undefined>;
  envAllowlist: string[];
  limits?: Partial<SandboxLimits>;
  signal?: AbortSignal;
}

export interface SandboxResult {
  exitCode: number | null;
  signal: string | null;
  stdout: string;
  stderr: string;
  timedOut: boolean;
  aborted: boolean;
  outputTruncated: boolean;
  durationMs: number;
}

export function buildSandboxEnv(
  source: Record<string, string | undefined>,
  allowlist: string[],
): Record<string, string> {
  const env: Record<string, string> = {};
  for (const key of allowlist) {
    const value = source[key];
    if (value !== undefined) {
      env[key] = value;
    }
  }
  if (env.PATH === undefined && source.PATH !== undefined) {
    env.PATH = source.PATH;
  }
  return env;
}

export function canIsolateFilesystem(): boolean {
  if (bubblewrapUsable !== null) {
    return bubblewrapUsable;
  }
  if (!existsSync(BWRAP_BINARY)) {
    bubblewrapUsable = false;
    return bubblewrapUsable;
  }
  const probe = spawnSync(
    BWRAP_BINARY,
    ['--ro-bind', '/', '/', '--dev', '/dev', '--unshare-pid', '--', 'true'],
    { stdio: 'ignore', timeout: 5_000 },
  );
  bubblewrapUsable = probe.status === 0;
  return bubblewrapUsable;
}

export function buildBubblewrapCommand(command: string[], cwd: string): string[] {
  return [
    BWRAP_BINARY,
    '--ro-bind', '/', '/',
    '--dev', '/dev',
    '--proc', '/proc',
    '--tmpfs', '/tmp',
    '--bind', cwd, cwd,
    '--unshare-pid',
    '--unshare-ipc',
    '--unshare-uts',
    '--die-with-parent',
    '--chdir', cwd,
    '--',
    ...command,
  ];
}

export function buildSandboxCommand(command: string[], limits: SandboxLimits): string[] {
  if (!existsSync(PRLIMIT_BINARY)) {
    return command;
  }

  const args: string[] = [];
  if (limits.maxMemoryBytes !== undefined) {
    args.push(`--as=${limits.maxMemoryBytes}`);
  }
  if (limits.maxProcesses !== undefined) {
    args.push(`--nproc=${limits.maxProcesses}`);
  }
  if (limits.maxOutputBytes !== undefined) {
    args.push('--fsize=10485760');
  }
  if (args.length === 0) {
    return command;
  }
  return [PRLIMIT_BINARY, ...args, '--', ...command];
}

function resolveLimits(limits: Partial<SandboxLimits> | undefined): SandboxLimits {
  return { ...DEFAULT_SANDBOX_LIMITS, ...limits };
}

export async function runSandboxed(
  command: string[],
  options: SandboxOptions,
): Promise<SandboxResult> {
  const limits = resolveLimits(options.limits);
  const startedAt = Date.now();
  const env = buildSandboxEnv(options.env, options.envAllowlist);
  const limitedCommand = buildSandboxCommand(command, limits);
  const isolated =
    options.isolateFilesystem !== false && canIsolateFilesystem();
  const [binary, ...args] = isolated
    ? buildBubblewrapCommand(limitedCommand, options.cwd)
    : limitedCommand;

  let stdout = '';
  let stderr = '';
  let outputTruncated = false;
  let timedOut = false;
  let aborted = false;
  let killed = false;

  const child = spawn(binary!, args, {
    cwd: options.cwd,
    env,
    detached: true,
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  const killTree = (): void => {
    if (killed || child.pid === undefined) {
      return;
    }
    killed = true;
    try {
      process.kill(-child.pid, 'SIGKILL');
    } catch {
      child.kill('SIGKILL');
    }
  };

  const append = (current: string, chunk: Buffer): string => {
    const remaining = limits.maxOutputBytes - (stdout.length + stderr.length);
    if (remaining <= 0) {
      outputTruncated = true;
      killTree();
      return current;
    }
    const text = chunk.toString('utf8').slice(0, remaining);
    if (text.length < chunk.toString('utf8').length) {
      outputTruncated = true;
      killTree();
    }
    return current + text;
  };

  child.stdout.on('data', (chunk: Buffer) => {
    stdout = append(stdout, chunk);
  });
  child.stderr.on('data', (chunk: Buffer) => {
    stderr = append(stderr, chunk);
  });

  const timer = setTimeout(() => {
    timedOut = true;
    killTree();
  }, limits.timeoutMs);

  const onAbort = (): void => {
    aborted = true;
    killTree();
  };
  options.signal?.addEventListener('abort', onAbort, { once: true });

  const result = await new Promise<{ code: number | null; signal: string | null }>(
    (resolve, reject) => {
      child.once('error', reject);
      child.once('close', (code, signal) => resolve({ code, signal }));
    },
  ).finally(() => {
    clearTimeout(timer);
    options.signal?.removeEventListener('abort', onAbort);
  });

  return {
    exitCode: result.code,
    signal: result.signal,
    stdout,
    stderr,
    timedOut,
    aborted,
    outputTruncated,
    durationMs: Date.now() - startedAt,
  };
}
