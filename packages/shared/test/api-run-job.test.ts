import { describe, expect, test } from 'bun:test';
import { ApiRunJobValidationError, parseApiRunJob } from '../src/jobs/api-run-job';

function validJob(): Record<string, unknown> {
  return {
    schemaVersion: 1,
    kind: 'api',
    runId: 'run-1',
    projectId: 'acme-storefront',
    testCaseIds: ['case-1'],
    environment: { id: 'env-1', name: 'Local' },
    baseUrl: 'http://127.0.0.1:3000',
    timeoutMs: 5000,
    variables: [{ key: 'baseURL', value: 'http://127.0.0.1:3000' }],
    apiTests: [
      {
        testCaseId: 'case-1',
        name: 'API smoke',
        steps: [
          {
            name: 'Get',
            method: 'GET',
            url: '{{baseURL}}/health',
            params: [],
            headers: [],
            bodyType: 'none',
            body: '',
            formFields: [],
            expectations: [{ id: '1', text: 'Status code equals 200', actual: 'Pending' }],
            extractions: [],
          },
        ],
      },
    ],
  };
}

describe('parseApiRunJob', () => {
  test('menerima payload valid', () => {
    const job = parseApiRunJob(validJob());
    expect(job.kind).toBe('api');
    expect(job.baseUrl).toBe('http://127.0.0.1:3000/');
    expect(job.apiTests[0]?.steps[0]?.method).toBe('GET');
  });

  test('menolak schemaVersion yang tidak didukung', () => {
    expect(() => parseApiRunJob({ ...validJob(), schemaVersion: 2 })).toThrow(ApiRunJobValidationError);
  });

  test('menolak testCaseIds yang tidak punya definisi test', () => {
    expect(() => parseApiRunJob({ ...validJob(), testCaseIds: ['case-1', 'case-2'] })).toThrow(
      'tidak memiliki definisi test',
    );
  });

  test('menolak baseUrl dengan kredensial', () => {
    expect(() => parseApiRunJob({ ...validJob(), baseUrl: 'http://user:pass@example.com' })).toThrow(
      'tidak boleh berisi kredensial',
    );
  });
});
