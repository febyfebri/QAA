import { jest } from '@jest/globals';
import { PrismaService } from '../../prisma/prisma.service';
import { TestCasesService } from './test-cases.service';

const testCase = {
  id: 'case-1',
  key: 'TC-1001',
  name: 'Checkout smoke',
  description: '',
  type: 'UI',
  suiteId: null,
  priority: 'High',
  status: 'Draft',
  tags: ['@smoke'],
  owner: 'Sarah Kim',
  jiraKey: 'QA-1',
  steps: [],
  apiSteps: [],
  dataParameters: [],
  preconditions: [],
  settings: {
    browsers: ['Chromium'],
    viewport: '1440 x 900 (Desktop)',
    timeoutMs: 30000,
    retries: 2,
    continueOnFailure: false,
  },
  lastResult: 'Not run',
  lastRunAt: null,
  durationMs: null,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-02T00:00:00.000Z'),
};

describe('TestCasesService', () => {
  const findMany = jest.fn<(...args: unknown[]) => Promise<unknown>>();
  const findUnique = jest.fn<(...args: unknown[]) => Promise<unknown>>();
  const create = jest.fn<(...args: unknown[]) => Promise<unknown>>();
  const update = jest.fn<(...args: unknown[]) => Promise<unknown>>();
  const deleteCase = jest.fn<(...args: unknown[]) => Promise<unknown>>();
  const findSuite = jest.fn<(...args: unknown[]) => Promise<unknown>>();

  const prisma = {
    testCase: { findMany, findUnique, create, update, delete: deleteCase },
    testSuite: { findUnique: findSuite },
  } as unknown as PrismaService;

  let service: TestCasesService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new TestCasesService(prisma);
  });

  it('maps list results to response DTOs', async () => {
    findMany.mockResolvedValue([testCase]);

    await expect(service.findAll({ q: 'checkout' })).resolves.toEqual([
      expect.objectContaining({ id: 'case-1', key: 'TC-1001', tags: ['@smoke'] }),
    ]);
  });

  it('creates a test case with generated key', async () => {
    create.mockResolvedValue(testCase);

    await expect(service.create({ name: 'Checkout smoke' })).resolves.toMatchObject({
      id: 'case-1',
    });
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          name: 'Checkout smoke',
          key: expect.stringMatching(/^TC-[A-Z0-9]{8}$/),
        }),
      }),
    );
  });

  it('rejects a missing suite', async () => {
    findSuite.mockResolvedValue(null);

    await expect(
      service.create({ name: 'Nested', suiteId: 'missing' }),
    ).rejects.toThrow('Test suite missing not found');
    expect(create).not.toHaveBeenCalled();
  });

  it('rejects a duplicate key', async () => {
    findUnique.mockResolvedValue({ id: 'other' });

    await expect(
      service.create({ name: 'Duplicate', key: 'TC-1001' }),
    ).rejects.toThrow('already exists');
  });

  it('merges settings on update', async () => {
    findUnique.mockResolvedValue(testCase);
    update.mockResolvedValue(testCase);

    await service.update('case-1', { settings: { retries: 4 } });

    expect(update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          settings: expect.objectContaining({ retries: 4, timeoutMs: 30000 }),
        }),
      }),
    );
  });

  it('throws when the test case does not exist', async () => {
    findUnique.mockResolvedValue(null);

    await expect(service.findOne('missing')).rejects.toThrow('not found');
    await expect(service.remove('missing')).rejects.toThrow('not found');
  });
});
