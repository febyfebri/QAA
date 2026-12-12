import { describe, expect, test } from 'bun:test';
import { assertAllowedTarget, isBlockedHost } from '../src/sandbox/network-guard';
import { buildSandboxEnv, runSandboxed } from '../src/sandbox/run-process';
import { resolveWorkspacePath } from '../src/sandbox/workspace-path';

describe('resolveWorkspacePath', () => {
  test('mengizinkan path di dalam workspace', () => {
    expect(resolveWorkspacePath('/tmp/ws', 'tests/a.spec.ts')).toBe('/tmp/ws/tests/a.spec.ts');
  });

  test('menolak path yang keluar dari workspace', () => {
    expect(() => resolveWorkspacePath('/tmp/ws', '../escape.sh')).toThrow('keluar dari workspace');
    expect(() => resolveWorkspacePath('/tmp/ws', '/etc/passwd')).toThrow('keluar dari workspace');
    expect(() => resolveWorkspacePath('/tmp/ws', '')).toThrow('tidak boleh kosong');
  });
});

describe('network-guard', () => {
  test('mengizinkan host yang ada di allowlist', () => {
    expect(assertAllowedTarget('https://api.example.com/v1', { allowedHosts: ['api.example.com'] }).hostname).toBe('api.example.com');
  });

  test('memblokir alamat privat, metadata, dan localhost', () => {
    expect(isBlockedHost('169.254.169.254')).toBe(true);
    expect(isBlockedHost('127.0.0.1')).toBe(true);
    expect(isBlockedHost('10.1.2.3')).toBe(true);
    expect(isBlockedHost('192.168.1.10')).toBe(true);
    expect(isBlockedHost('172.20.0.5')).toBe(true);
    expect(isBlockedHost('localhost')).toBe(true);
    expect(isBlockedHost('metadata.google.internal')).toBe(true);
    expect(isBlockedHost('::1')).toBe(true);
    expect(isBlockedHost('8.8.8.8')).toBe(false);
  });

  test('menolak host di luar allowlist', () => {
    expect(() => assertAllowedTarget('https://evil.example.com', { allowedHosts: ['api.example.com'] })).toThrow('allowlist');
    expect(() => assertAllowedTarget('http://169.254.169.254/latest/meta-data', { allowedHosts: ['api.example.com'] })).toThrow('diblokir');
    expect(() => assertAllowedTarget('http://localhost:3000', { allowedHosts: ['api.example.com'] })).toThrow('diblokir');
  });

  test('menolak kredensial dan protokol selain http(s)', () => {
    expect(() => assertAllowedTarget('https://user:pass@api.example.com', { allowedHosts: ['api.example.com'] })).toThrow('kredensial');
    expect(() => assertAllowedTarget('file:///etc/passwd', { allowedHosts: [] })).toThrow('http');
  });
});

describe('buildSandboxEnv', () => {
  test('hanya meneruskan variabel yang diizinkan', () => {
    const env = buildSandboxEnv(
      { PATH: '/usr/bin', ALLOWED: 'yes', SECRET: 'no' },
      ['ALLOWED'],
    );
    expect(env).toEqual({ PATH: '/usr/bin', ALLOWED: 'yes' });
  });
});

describe('runSandboxed', () => {
  const limits = { timeoutMs: 5_000, maxOutputBytes: 10_000, maxMemoryBytes: undefined, maxProcesses: undefined };

  test('menjalankan perintah dan menangkap output', async () => {
    const result = await runSandboxed(
      [process.execPath, '-e', "console.log('halo')"],
      { cwd: process.cwd(), env: process.env, envAllowlist: [], limits },
    );
    expect(result.exitCode).toBe(0);
    expect(result.stdout.trim()).toBe('halo');
    expect(result.timedOut).toBe(false);
  });

  test('menghentikan proses saat timeout', async () => {
    const result = await runSandboxed(
      [process.execPath, '-e', 'setInterval(() => {}, 1000)'],
      { cwd: process.cwd(), env: process.env, envAllowlist: [], limits: { ...limits, timeoutMs: 300 } },
    );
    expect(result.timedOut).toBe(true);
    expect(result.durationMs).toBeLessThan(5_000);
  });

  test('membatasi ukuran output', async () => {
    const result = await runSandboxed(
      [process.execPath, '-e', "console.log('x'.repeat(50_000))"],
      { cwd: process.cwd(), env: process.env, envAllowlist: [], limits: { ...limits, maxOutputBytes: 100 } },
    );
    expect(result.outputTruncated).toBe(true);
    expect(result.stdout.length).toBeLessThanOrEqual(100);
  });
});
