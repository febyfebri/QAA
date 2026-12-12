import { jest } from '@jest/globals';
import { encryptSecret } from '../../lib/secret-cipher';
import { PrismaService } from '../../prisma/prisma.service';
import { EnvironmentsService } from './environments.service';

describe('EnvironmentsService', () => {
  const findUnique = jest.fn<(...args: unknown[]) => Promise<unknown>>();
  const update = jest.fn<(...args: unknown[]) => Promise<unknown>>();
  const findFirst = jest.fn<(...args: unknown[]) => Promise<unknown>>();

  const prisma = {
    environment: { findUnique, update },
    environmentVariable: { findFirst },
  } as unknown as PrismaService;

  let service: EnvironmentsService;

  beforeEach(() => {
    jest.clearAllMocks();
    process.env['SECRETS_ENCRYPTION_KEY'] = Buffer.alloc(32, 7).toString('base64');
    service = new EnvironmentsService(prisma);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('testConnection', () => {
    it('stores Online when the endpoint responds successfully', async () => {
      findUnique.mockResolvedValue({ id: 'env-1', url: 'https://example.test' });
      update.mockResolvedValue({});
      jest
        .spyOn(globalThis, 'fetch')
        .mockResolvedValue(new Response(null, { status: 200 }));

      const result = await service.testConnection('env-1');

      expect(result.status).toBe('Online');
      expect(result.latencyMs).not.toBeNull();
      expect(update).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: 'env-1' } }),
      );
    });

    it('stores Degraded when the endpoint returns an error status', async () => {
      findUnique.mockResolvedValue({ id: 'env-1', url: 'https://example.test' });
      update.mockResolvedValue({});
      jest
        .spyOn(globalThis, 'fetch')
        .mockResolvedValue(new Response(null, { status: 503 }));

      const result = await service.testConnection('env-1');

      expect(result.status).toBe('Degraded');
    });

    it('stores Offline when the request fails', async () => {
      findUnique.mockResolvedValue({ id: 'env-1', url: 'https://example.test' });
      update.mockResolvedValue({});
      jest
        .spyOn(globalThis, 'fetch')
        .mockRejectedValue(new Error('network error'));

      const result = await service.testConnection('env-1');

      expect(result.status).toBe('Offline');
      expect(result.latencyMs).toBeNull();
    });

    it('rejects a missing environment', async () => {
      findUnique.mockResolvedValue(null);

      await expect(service.testConnection('missing')).rejects.toThrow(
        'not found',
      );
    });
  });

  describe('revealVariable', () => {
    it('decrypts secret values', async () => {
      findFirst.mockResolvedValue({
        id: 'var-1',
        key: 'API_TOKEN',
        type: 'secret',
        value: encryptSecret('s3cr3t'),
      });

      await expect(service.revealVariable('env-1', 'var-1')).resolves.toEqual({
        id: 'var-1',
        key: 'API_TOKEN',
        value: 's3cr3t',
      });
    });

    it('returns plain values as-is', async () => {
      findFirst.mockResolvedValue({
        id: 'var-2',
        key: 'BASE_URL',
        type: 'plain',
        value: 'http://localhost:3000',
      });

      await expect(service.revealVariable('env-1', 'var-2')).resolves.toEqual({
        id: 'var-2',
        key: 'BASE_URL',
        value: 'http://localhost:3000',
      });
    });

    it('rejects a variable outside the environment', async () => {
      findFirst.mockResolvedValue(null);

      await expect(service.revealVariable('env-1', 'other')).rejects.toThrow(
        'not found',
      );
    });
  });
});
