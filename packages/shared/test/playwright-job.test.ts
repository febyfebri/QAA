import { describe, expect, test } from 'bun:test';
import { JobValidationError, parsePlaywrightJob } from '../src/jobs/playwright-job';

function validJob(): Record<string, unknown> {
  return {
    schemaVersion: 1,
    runId: 'run-001',
    projectId: 'project-001',
    testCaseIds: ['tc-001'],
    environment: { name: 'Local' },
    baseUrl: 'http://127.0.0.1:3000',
    timeoutMs: 30_000,
    tests: [
      {
        testCaseId: 'tc-001',
        name: 'Halaman utama',
        steps: [
          { action: 'navigate', url: '/' },
          { action: 'assertVisible', selector: 'h1' },
          { action: 'assertText', selector: 'h1', expected: 'QA' },
        ],
      },
    ],
  };
}

describe('parsePlaywrightJob', () => {
  test('menerima payload yang valid', () => {
    const job = parsePlaywrightJob(validJob());

    expect(job.schemaVersion).toBe(1);
    expect(job.baseUrl).toBe('http://127.0.0.1:3000/');
    expect(job.testCaseIds).toEqual(['tc-001']);
    expect(job.environment.name).toBe('Local');
    expect(job.tests).toHaveLength(1);
    expect(job.tests[0]?.steps).toHaveLength(3);
  });

  test('menolak versi schema yang tidak dikenal', () => {
    const job = { ...validJob(), schemaVersion: 2 };

    expect(() => parsePlaywrightJob(job)).toThrow(JobValidationError);
  });

  test('menolak base URL yang tidak aman', () => {
    expect(() => parsePlaywrightJob({ ...validJob(), baseUrl: 'file:///etc/passwd' })).toThrow(
      JobValidationError,
    );
    expect(() =>
      parsePlaywrightJob({ ...validJob(), baseUrl: 'http://user:secret@example.com' }),
    ).toThrow(JobValidationError);
  });

  test('menolak step yang tidak dikenal', () => {
    const job = validJob();
    job.tests = [
      {
        testCaseId: 'tc-001',
        name: 'Step invalid',
        steps: [{ action: 'evaluate', script: 'alert(1)' }],
      },
    ];

    expect(() => parsePlaywrightJob(job)).toThrow(JobValidationError);
  });

  test('menerima aksi UI tambahan', () => {
    const job = validJob();
    job.tests = [
      {
        testCaseId: 'tc-001',
        name: 'Aksi tambahan',
        steps: [
          { action: 'select', selector: '#role', value: 'dev' },
          { action: 'hover', selector: '#menu' },
          { action: 'waitFor', selector: '#toast', state: 'hidden' },
          { action: 'assertUrl', expected: '/checkout' },
          { action: 'assertCount', selector: 'li', expected: 2 },
        ],
      },
    ];

    const parsed = parsePlaywrightJob(job);
    expect(parsed.tests[0]?.steps).toHaveLength(5);
  });

  test('menolak state waitFor dan jumlah assertCount yang tidak valid', () => {
    const job = validJob();
    job.tests = [
      {
        testCaseId: 'tc-001',
        name: 'Aksi invalid',
        steps: [{ action: 'waitFor', selector: '#toast', state: 'detached' }],
      },
    ];
    expect(() => parsePlaywrightJob(job)).toThrow(JobValidationError);

    job.tests = [
      {
        testCaseId: 'tc-001',
        name: 'Aksi invalid',
        steps: [{ action: 'assertCount', selector: 'li', expected: -1 }],
      },
    ];
    expect(() => parsePlaywrightJob(job)).toThrow(JobValidationError);
  });

  test('menolak testCaseId duplikat', () => {
    const job = validJob();
    job.testCaseIds = ['tc-001', 'tc-001'];
    job.tests = [
      { testCaseId: 'tc-001', name: 'A', steps: [{ action: 'navigate', url: '/' }] },
    ];

    expect(() => parsePlaywrightJob(job)).toThrow(JobValidationError);
  });

  test('menolak test yang tidak terdaftar di testCaseIds', () => {
    const job = validJob();
    job.testCaseIds = ['tc-001'];
    job.tests = [
      { testCaseId: 'tc-001', name: 'A', steps: [{ action: 'navigate', url: '/' }] },
      { testCaseId: 'tc-002', name: 'B', steps: [{ action: 'navigate', url: '/' }] },
    ];

    expect(() => parsePlaywrightJob(job)).toThrow(JobValidationError);
  });
});
