import { jest } from '@jest/globals';
import { BadRequestException, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { PrismaService } from '../../prisma/prisma.service';
import { contentTypeFor, TestRunArtifactsService } from './test-run-artifacts.service';

function configWith(values: Record<string, string>): ConfigService {
  return { get: (key: string) => values[key] } as unknown as ConfigService;
}

describe('TestRunArtifactsService', () => {
  const findFirst = jest.fn<(...args: unknown[]) => Promise<unknown>>();
  const prisma = { testRunResult: { findFirst } } as unknown as PrismaService;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('menentukan content type dari ekstensi', () => {
    expect(contentTypeFor('a/b/screenshot.png')).toBe('image/png');
    expect(contentTypeFor('trace.zip')).toBe('application/zip');
    expect(contentTypeFor('unknown.bin')).toBe('application/octet-stream');
  });

  test('menolak index yang tidak valid', async () => {
    const service = new TestRunArtifactsService(configWith({}), prisma);
    await expect(service.getArtifact('run-1', 'result-1', -1)).rejects.toThrow(BadRequestException);
    await expect(service.getArtifact('run-1', 'result-1', 1.5)).rejects.toThrow(BadRequestException);
  });

  test('menolak result yang bukan milik run', async () => {
    findFirst.mockResolvedValue(null);
    const service = new TestRunArtifactsService(configWith({}), prisma);
    await expect(service.getArtifact('run-1', 'result-x', 0)).rejects.toThrow(NotFoundException);
  });

  test('menolak index artefak yang tidak ada', async () => {
    findFirst.mockResolvedValue({ artifacts: ['runs/a/trace.zip'] });
    const service = new TestRunArtifactsService(configWith({}), prisma);
    await expect(service.getArtifact('run-1', 'result-1', 2)).rejects.toThrow(NotFoundException);
  });

  test('gagal jelas saat S3 belum dikonfigurasi', async () => {
    findFirst.mockResolvedValue({ artifacts: ['runs/a/trace.zip'] });
    const service = new TestRunArtifactsService(configWith({}), prisma);
    await expect(service.getArtifact('run-1', 'result-1', 0)).rejects.toThrow(ServiceUnavailableException);
  });

  test('mengambil artefak dari S3 saat dikonfigurasi', async () => {
    findFirst.mockResolvedValue({ artifacts: ['runs/a/tc-1/screenshot.png'] });
    const service = new TestRunArtifactsService(
      configWith({
        S3_ENDPOINT: 'http://127.0.0.1:9000',
        S3_BUCKET: 'qa-artifacts',
        S3_FORCE_PATH_STYLE: 'true',
      }),
      prisma,
    );
    // GetObject diarahkan ke endpoint lokal yang tidak punya objek: harus NotFound, bukan crash.
    await expect(service.getArtifact('run-1', 'result-1', 0)).rejects.toThrow(NotFoundException);
  });
});
