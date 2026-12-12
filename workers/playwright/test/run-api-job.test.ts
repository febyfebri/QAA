import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import type { ApiRunJob, ApiStepDefinition } from '@qa/shared';
import type { Logger } from '../src/lib/logger';
import { getJsonPath, runApiJob } from '../src/runner/run-api-job';

const logger: Logger = {
  debug: () => undefined,
  info: () => undefined,
  warn: () => undefined,
  error: () => undefined,
};

let server: ReturnType<typeof Bun.serve>;
let baseUrl: string;

function step(overrides: Partial<ApiStepDefinition>): ApiStepDefinition {
  return {
    name: 'step',
    method: 'GET',
    url: '/',
    params: [],
    headers: [],
    bodyType: 'none',
    body: '',
    formFields: [],
    expectations: [],
    extractions: [],
    ...overrides,
  };
}

function job(steps: ApiStepDefinition[]): ApiRunJob {
  return {
    schemaVersion: 1,
    kind: 'api',
    runId: 'run-test',
    projectId: 'acme-storefront',
    testCaseIds: ['case-1'],
    environment: { id: 'env-1', name: 'Local' },
    baseUrl,
    timeoutMs: 5_000,
    variables: [{ key: 'baseURL', value: baseUrl }],
    apiTests: [{ testCaseId: 'case-1', name: 'API smoke', steps }],
  };
}

beforeAll(() => {
  server = Bun.serve({
    port: 0,
    async fetch(request) {
      const url = new URL(request.url);
      if (request.method === 'POST' && url.pathname === '/posts') {
        const body = (await request.json()) as { title?: string };
        return Response.json({ id: 42, title: body.title }, { status: 201 });
      }
      if (url.pathname === '/posts/42') {
        return Response.json({ id: 42, title: 'hello' });
      }
      return Response.json({ error: 'not found' }, { status: 404 });
    },
  });
  baseUrl = `http://127.0.0.1:${server.port}`;
});

afterAll(() => {
  server.stop(true);
});

describe('getJsonPath', () => {
  test('mengambil nested object dan array index', () => {
    const value = { data: { items: [{ id: 7 }] } };
    expect(getJsonPath(value, '$.data.items[0].id')).toBe(7);
    expect(getJsonPath(value, '$.missing')).toBeUndefined();
  });
});

describe('runApiJob', () => {
  test('menjalankan request, expectation, dan extraction', async () => {
    const results = await runApiJob(
      job([
        step({
          name: 'Create Post',
          method: 'POST',
          url: '{{baseURL}}/posts',
          bodyType: 'json',
          body: JSON.stringify({ title: 'hello' }),
          expectations: [{ id: '1', text: 'Status code equals 201', actual: 'Pending' }],
          extractions: [{ id: '1', path: '$.id', variable: 'id' }],
        }),
        step({
          name: 'Get Post',
          url: '{{baseUrl}}/posts/{{id}}',
          expectations: [{ id: '1', text: 'Status code equals 200', actual: 'Pending' }],
        }),
      ]),
      { logger },
    );

    expect(results).toHaveLength(1);
    expect(results[0]).toMatchObject({ testCaseId: 'case-1', status: 'passed', error: null });
  });

  test('menormalkan slash ganda saat variabel baseUrl berakhiran slash', async () => {
    const results = await runApiJob(
      {
        ...job([
          step({
            name: 'Get Post',
            url: '{{baseURL}}/posts/42',
            expectations: [{ id: '1', text: 'Status code equals 200', actual: 'Pending' }],
          }),
        ]),
        variables: [{ key: 'baseURL', value: `${baseUrl}/` }],
      },
      { logger },
    );

    expect(results[0]?.status).toBe('passed');
  });

  test('menandai gagal saat expectation tidak terpenuhi', async () => {
    const results = await runApiJob(
      job([
        step({
          name: 'Missing',
          url: '/missing',
          expectations: [{ id: '1', text: 'Status code equals 200', actual: 'Pending' }],
        }),
      ]),
      { logger },
    );

    expect(results[0]?.status).toBe('failed');
    expect(results[0]?.error).toContain('Expectation gagal');
    expect(results[0]?.error).toContain('actual: 404');
  });

  test('memblokir target di luar allowlist environment', async () => {
    const results = await runApiJob(
      job([step({ name: 'Metadata', url: 'http://169.254.169.254/latest/meta-data' })]),
      { logger },
    );

    expect(results[0]?.status).toBe('failed');
    expect(results[0]?.error).toContain('diblokir');
  });

  test('menandai gagal saat variabel tidak didefinisikan', async () => {
    const results = await runApiJob(
      job([step({ name: 'Unknown var', url: '{{tidakAda}}/x' })]),
      { logger },
    );

    expect(results[0]?.status).toBe('failed');
    expect(results[0]?.error).toContain('belum didefinisikan');
  });
});
