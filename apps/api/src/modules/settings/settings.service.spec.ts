import { jest } from '@jest/globals';
import { BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { encryptSecret } from '../../lib/secret-cipher';
import { SettingsService } from './settings.service';

const TEST_KEY = Buffer.alloc(32, 9).toString('base64');
const storedAiSetting = {
  id: 'default',
  baseUrl: 'https://ai.example.com/v1',
  model: 'model-x',
  apiKey: '',
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
};

describe('SettingsService', () => {
  const findUnique = jest.fn<(...args: unknown[]) => Promise<unknown>>();
  const upsert = jest.fn<(...args: unknown[]) => Promise<unknown>>();
  const prisma = { aiSetting: { findUnique, upsert } } as unknown as PrismaService;
  let service: SettingsService;
  const previousKey = process.env['SECRETS_ENCRYPTION_KEY'];

  beforeEach(() => {
    jest.clearAllMocks();
    process.env['SECRETS_ENCRYPTION_KEY'] = TEST_KEY;
    service = new SettingsService(prisma);
  });

  afterEach(() => {
    if (previousKey === undefined) delete process.env['SECRETS_ENCRYPTION_KEY'];
    else process.env['SECRETS_ENCRYPTION_KEY'] = previousKey;
  });

  it('memakai default saat belum ada konfigurasi', async () => {
    findUnique.mockResolvedValue(null);

    await expect(service.getAiSetting()).resolves.toMatchObject({
      baseUrl: 'https://api.openai.com/v1',
      model: 'gpt-4o-mini',
      hasApiKey: false,
      apiKeyHint: null,
      source: 'environment',
    });
  });

  it('memask API key tersimpan dan tidak mengembalikan nilai asli', async () => {
    findUnique.mockResolvedValue({ ...storedAiSetting, apiKey: encryptSecret('sk-rahasia-1234') });

    const result = await service.getAiSetting();

    expect(result.hasApiKey).toBe(true);
    expect(result.apiKeyHint).toBe('••••1234');
    expect(JSON.stringify(result)).not.toContain('sk-rahasia');
    expect(result.source).toBe('database');
  });

  it('menyimpan baseUrl ternormalisasi dan API key terenkripsi', async () => {
    findUnique.mockResolvedValue(null);
    upsert.mockResolvedValue(storedAiSetting);

    await service.updateAiSetting({
      baseUrl: 'https://ai.example.com/v1/',
      model: ' model-x ',
      apiKey: 'sk-baru-5678',
    });

    const call = upsert.mock.calls[0][0] as { update: { baseUrl: string; model: string; apiKey: string } };
    expect(call.update.baseUrl).toBe('https://ai.example.com/v1');
    expect(call.update.model).toBe('model-x');
    expect(call.update.apiKey).not.toBe('sk-baru-5678');
    expect(call.update.apiKey).toMatch(/^v1:/);
  });

  it('mempertahankan key lama bila apiKey kosong', async () => {
    findUnique.mockResolvedValue(storedAiSetting);
    upsert.mockResolvedValue(storedAiSetting);

    await service.updateAiSetting({ model: 'model-y' });

    const call = upsert.mock.calls[0][0] as { update: Record<string, unknown> };
    expect(call.update).toEqual({ model: 'model-y' });
  });

  it('menghapus API key bila clearApiKey', async () => {
    findUnique.mockResolvedValue(storedAiSetting);
    upsert.mockResolvedValue(storedAiSetting);

    await service.updateAiSetting({ clearApiKey: true });

    const call = upsert.mock.calls[0][0] as { update: Record<string, unknown> };
    expect(call.update).toEqual({ apiKey: '' });
  });

  it('menolak baseUrl yang tidak aman', async () => {
    await expect(service.updateAiSetting({ baseUrl: 'file:///etc/passwd' })).rejects.toThrow(BadRequestException);
    await expect(service.updateAiSetting({ baseUrl: 'https://user:pass@ai.example.com' })).rejects.toThrow(BadRequestException);
  });
});
