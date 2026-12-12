import { describe, expect, test } from 'bun:test';
import { CodeRunJobValidationError, parseCodeRunJob } from '../src/jobs/code-run-job';

function validJob(): Record<string, unknown> {
  return {
    schemaVersion: 1,
    kind: 'code',
    runId: 'run-1',
    projectId: 'acme-storefront',
    testCaseIds: ['case-1'],
    environment: { id: 'env-1', name: 'Local' },
    baseUrl: 'http://127.0.0.1:3000',
    timeoutMs: 30_000,
    variables: [{ key: 'baseURL', value: 'http://127.0.0.1:3000' }],
    entry: 'tests/smoke.ts',
    files: [
      { path: 'tests/smoke.ts', content: 'export default async () => {};' },
      { path: 'tests/helpers.ts', content: 'export const x = 1;' },
    ],
  };
}

describe('parseCodeRunJob', () => {
  test('menerima payload valid dan menormalkan path', () => {
    const job = validJob();
    job.files = [
      { path: './tests//smoke.ts', content: '' },
      { path: 'tests/helpers.ts', content: '' },
    ];
    job.entry = 'tests/smoke.ts';

    const parsed = parseCodeRunJob(job);
    expect(parsed.kind).toBe('code');
    expect(parsed.files.map((file) => file.path)).toEqual(['tests/smoke.ts', 'tests/helpers.ts']);
    expect(parsed.entry).toBe('tests/smoke.ts');
  });

  test('menolak path absolut dan path traversal', () => {
    const absolute = validJob();
    absolute.files = [{ path: '/etc/passwd', content: '' }];
    absolute.entry = '/etc/passwd';
    expect(() => parseCodeRunJob(absolute)).toThrow(CodeRunJobValidationError);

    const traversal = validJob();
    traversal.files = [{ path: '../escape.ts', content: '' }];
    traversal.entry = '../escape.ts';
    expect(() => parseCodeRunJob(traversal)).toThrow(CodeRunJobValidationError);
  });

  test('menolak entry yang tidak ada di files', () => {
    expect(() => parseCodeRunJob({ ...validJob(), entry: 'tests/missing.ts' })).toThrow(
      'tidak ada di daftar files',
    );
  });

  test('menolak file duplikat', () => {
    const job = validJob();
    job.files = [
      { path: 'tests/smoke.ts', content: '' },
      { path: './tests/smoke.ts', content: '' },
    ];
    expect(() => parseCodeRunJob(job)).toThrow('duplikat');
  });

  test('menolak lebih dari satu test case', () => {
    expect(() => parseCodeRunJob({ ...validJob(), testCaseIds: ['a', 'b'] })).toThrow(
      'satu test case',
    );
  });

  test('menolak schemaVersion yang tidak didukung', () => {
    expect(() => parseCodeRunJob({ ...validJob(), schemaVersion: 2 })).toThrow(
      CodeRunJobValidationError,
    );
  });
});
