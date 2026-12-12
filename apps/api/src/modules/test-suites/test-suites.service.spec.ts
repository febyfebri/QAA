import { jest } from '@jest/globals';
import { PrismaService } from '../../prisma/prisma.service';
import { TestSuitesService } from './test-suites.service';

const suite = {
  id: 'suite-1',
  name: 'Checkout Smoke',
  description: '',
  parentSuiteId: null,
  owner: 'Sarah Kim',
  tags: ['@smoke'],
  defaultEnvironment: 'Staging',
  browsers: ['Chromium'],
  runMode: 'parallel',
  maxWorkers: 4,
  retryCount: 2,
  timeoutSeconds: 120,
  stopOnFailure: false,
  runOnSchedule: true,
  cronPreset: 'daily',
  timezone: 'UTC',
  cronExpression: '0 2 * * *',
  notifyOnFailure: true,
  slackChannel: '#qa-alerts',
  emailRecipients: '',
  status: 'Passed',
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-02T00:00:00.000Z'),
};

describe('TestSuitesService', () => {
  const findMany = jest.fn<(...args: unknown[]) => Promise<unknown>>();
  const findUnique = jest.fn<(...args: unknown[]) => Promise<unknown>>();
  const create = jest.fn<(...args: unknown[]) => Promise<unknown>>();
  const update = jest.fn<(...args: unknown[]) => Promise<unknown>>();
  const deleteSuite = jest.fn<(...args: unknown[]) => Promise<unknown>>();

  const prisma = {
    testSuite: { findMany, findUnique, create, update, delete: deleteSuite },
  } as unknown as PrismaService;

  let service: TestSuitesService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new TestSuitesService(prisma);
  });

  it('maps list results to response DTOs', async () => {
    findMany.mockResolvedValue([suite]);

    await expect(service.findAll({ q: 'checkout' })).resolves.toEqual([
      expect.objectContaining({ id: 'suite-1', name: 'Checkout Smoke', tags: ['@smoke'] }),
    ]);
    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({ orderBy: { updatedAt: 'desc' } }),
    );
  });

  it('creates a suite', async () => {
    create.mockResolvedValue(suite);

    await expect(service.create({ name: 'Checkout Smoke' })).resolves.toMatchObject({
      id: 'suite-1',
    });
    expect(create).toHaveBeenCalledWith({ data: { name: 'Checkout Smoke' } });
  });

  it('rejects a missing parent suite', async () => {
    findUnique.mockResolvedValue(null);

    await expect(
      service.create({ name: 'Nested', parentSuiteId: 'missing' }),
    ).rejects.toThrow('Parent suite missing not found');
    expect(create).not.toHaveBeenCalled();
  });

  it('rejects a suite as its own parent', async () => {
    findUnique.mockResolvedValue({ id: 'suite-1' });

    await expect(service.update('suite-1', { parentSuiteId: 'suite-1' })).rejects.toThrow(
      'tidak boleh menjadi parent',
    );
  });

  it('throws when the suite does not exist', async () => {
    findUnique.mockResolvedValue(null);

    await expect(service.findOne('missing')).rejects.toThrow('not found');
    await expect(service.remove('missing')).rejects.toThrow('not found');
  });
});
