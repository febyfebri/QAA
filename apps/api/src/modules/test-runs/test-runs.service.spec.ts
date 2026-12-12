import { jest } from '@jest/globals';
import { PrismaService } from '../../prisma/prisma.service';
import { TestRunQueueService } from './test-run-queue.service';
import { TestRunsService } from './test-runs.service';

const run = {
  id: 'run-1',
  projectId: 'acme-storefront',
  name: 'Staging · 1 cases · Manual',
  suiteId: 'suite-1',
  environmentId: 'env-1',
  trigger: 'Manual',
  triggeredBy: 'Sarah Kim',
  browsers: ['Chromium'],
  type: 'UI',
  status: 'queued',
  jobPayload: JSON.stringify({ testCaseIds: ['case-1'] }),
  error: null,
  queuedAt: new Date('2026-01-01T00:00:00.000Z'),
  startedAt: null,
  finishedAt: null,
  suite: { name: 'Core E-Commerce' },
  environment: { name: 'Staging' },
  results: [],
};

const uiCase = {
  id: 'case-1',
  name: 'Checkout smoke',
  type: 'UI',
  steps: [
    { id: '1', action: 'Navigate', target: '/checkout', value: '', expected: '', enabled: true },
    { id: '2', action: 'Assert Visible', target: '#pay', value: '', expected: '', enabled: true },
  ],
  apiSteps: [],
};

const apiCase = {
  id: 'case-2',
  name: 'POST /v2/cart',
  type: 'API',
  steps: [],
  apiSteps: [{ id: '1', name: 'Apply promo', method: 'POST', url: '{{baseUrl}}/cart', params: [], headers: [], bodyType: 'json', body: '{}', formFields: [], expectations: [], extractions: [] }],
};

describe('TestRunsService', () => {
  const findMany = jest.fn<(...args: unknown[]) => Promise<unknown>>();
  const findUniqueRun = jest.fn<(...args: unknown[]) => Promise<unknown>>();
  const createRun = jest.fn<(...args: unknown[]) => Promise<unknown>>();
  const updateRun = jest.fn<(...args: unknown[]) => Promise<unknown>>();
  const deleteRun = jest.fn<(...args: unknown[]) => Promise<unknown>>();
  const findEnvironment = jest.fn<(...args: unknown[]) => Promise<unknown>>();
  const findSuite = jest.fn<(...args: unknown[]) => Promise<unknown>>();
  const findCases = jest.fn<(...args: unknown[]) => Promise<unknown>>();

  const prisma = {
    testRun: { findMany, findUnique: findUniqueRun, create: createRun, update: updateRun, delete: deleteRun },
    environment: { findUnique: findEnvironment },
    testSuite: { findUnique: findSuite },
    testCase: { findMany: findCases },
  } as unknown as PrismaService;
  const enqueue = jest.fn<(...args: unknown[]) => Promise<boolean>>().mockResolvedValue(true);
  const queue = { enqueue } as unknown as TestRunQueueService;

  const environment = {
    id: 'env-1',
    name: 'Staging',
    variables: [{ key: 'baseURL', value: 'https://staging.example.com', type: 'plain' }],
  };

  let service: TestRunsService;

  beforeEach(() => {
    jest.clearAllMocks();
    enqueue.mockResolvedValue(true);
    service = new TestRunsService(prisma, queue);
  });

  it('maps list results to response DTOs', async () => {
    findMany.mockResolvedValue([run]);

    await expect(service.findAll({ q: 'staging' })).resolves.toEqual([
      expect.objectContaining({
        id: 'run-1',
        suiteName: 'Core E-Commerce',
        environmentName: 'Staging',
        testCaseIds: ['case-1'],
      }),
    ]);
  });

  it('throws when the run does not exist', async () => {
    findUniqueRun.mockResolvedValue(null);

    await expect(service.findOne('missing')).rejects.toThrow('Test run missing not found');
  });

  it('creates a queued run with baseUrl from environment variables', async () => {
    findEnvironment.mockResolvedValue(environment);
    findCases.mockResolvedValue([uiCase, apiCase]);
    createRun.mockImplementation(async (args: unknown) => {
      const data = (args as { data: Record<string, unknown> }).data;
      return { ...run, ...data, suite: null, environment: { name: 'Staging' } };
    });

    const created = await service.create({
      environmentId: 'env-1',
      testCaseIds: ['case-1', 'case-2'],
    });

    expect(created.status).toBe('queued');
    expect(created.type).toBe('Mixed');
    expect(createRun.mock.calls[0][0]).toEqual(
      expect.objectContaining({
        data: expect.objectContaining({
          jobPayload: JSON.stringify({
            kind: 'run',
            testCaseIds: ['case-1', 'case-2'],
            uiTestCaseIds: ['case-1'],
            apiTestCaseIds: ['case-2'],
          }),
        }),
      }),
    );
    expect(enqueue).toHaveBeenCalledTimes(1);
    const [runId, jobs] = enqueue.mock.calls[0] as [string, { name: string; data: Record<string, unknown> }[]];
    expect(runId).toMatch(/^run_/);
    const uiJob = jobs.find((job) => job.name === 'run');
    const apiJob = jobs.find((job) => job.name === 'api-run');
    expect(uiJob?.data.tests).toEqual([
      {
        testCaseId: 'case-1',
        name: 'Checkout smoke',
        steps: [
          { action: 'navigate', url: 'https://staging.example.com/checkout' },
          { action: 'assertVisible', selector: '#pay' },
        ],
      },
    ]);
    expect(apiJob?.data).toEqual(
      expect.objectContaining({
        kind: 'api',
        baseUrl: 'https://staging.example.com',
        variables: [{ key: 'baseURL', value: 'https://staging.example.com' }],
        apiTests: [
          expect.objectContaining({
            testCaseId: 'case-2',
            steps: [expect.objectContaining({ method: 'POST', url: '{{baseUrl}}/cart' })],
          }),
        ],
      }),
    );
  });

  it('membuat job code untuk test case dengan kode Playwright', async () => {
    findEnvironment.mockResolvedValue(environment);
    findCases.mockResolvedValue([
      {
        id: 'case-3',
        name: 'Code check',
        type: 'UI',
        steps: [],
        apiSteps: [],
        code: {
          entry: 'tests/run.ts',
          files: [{ path: 'tests/run.ts', content: 'export default async () => {};' }],
        },
      },
    ]);
    createRun.mockImplementation(async (args: unknown) => {
      const data = (args as { data: Record<string, unknown> }).data;
      return { ...run, ...data, suite: null, environment: { name: 'Staging' } };
    });

    await service.create({ environmentId: 'env-1', testCaseIds: ['case-3'] });

    const jobs = enqueue.mock.calls[0][1] as { name: string; data: Record<string, unknown> }[];
    expect(jobs).toHaveLength(1);
    expect(jobs[0]).toEqual(
      expect.objectContaining({
        name: 'code-case-3',
        data: expect.objectContaining({
          kind: 'code',
          entry: 'tests/run.ts',
          testCaseIds: ['case-3'],
        }),
      }),
    );
  });

  it('rejects creation when the environment has no baseUrl variable', async () => {
    findEnvironment.mockResolvedValue({ ...environment, variables: [] });

    await expect(
      service.create({ environmentId: 'env-1', testCaseIds: ['case-1'] }),
    ).rejects.toThrow('belum memiliki variabel baseUrl');
  });

  it('rejects creation when a test case is missing', async () => {
    findEnvironment.mockResolvedValue(environment);
    findCases.mockResolvedValue([uiCase]);

    await expect(
      service.create({ environmentId: 'env-1', testCaseIds: ['case-1', 'case-404'] }),
    ).rejects.toThrow('Test case tidak ditemukan: case-404');
  });

  it('cancels a queued run', async () => {
    findUniqueRun.mockResolvedValue(run);
    updateRun.mockResolvedValue({ ...run, status: 'cancelled', finishedAt: new Date() });

    await expect(service.cancel('run-1')).resolves.toEqual(
      expect.objectContaining({ status: 'cancelled' }),
    );
  });

  it('refuses to cancel a finished run', async () => {
    findUniqueRun.mockResolvedValue({ ...run, status: 'passed' });

    await expect(service.cancel('run-1')).rejects.toThrow('sudah selesai');
  });

  it('refuses to delete a running run', async () => {
    findUniqueRun.mockResolvedValue({ ...run, status: 'running' });

    await expect(service.remove('run-1')).rejects.toThrow('sedang berjalan');
  });
});
