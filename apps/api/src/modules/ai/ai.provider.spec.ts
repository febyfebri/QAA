import { afterEach, describe, expect, test } from '@jest/globals';
import type { ConfigService } from '@nestjs/config';
import type { PrismaService } from '../../prisma/prisma.service';
import { OpenAiCompatibleProvider } from './ai.provider';

const originalFetch = globalThis.fetch;

function provider(): OpenAiCompatibleProvider {
  const config = {
    get: (key: string) => (key === 'AI_API_KEY' ? 'test-key' : undefined),
  } as unknown as ConfigService;
  const prisma = {
    aiSetting: { findUnique: async () => null },
  } as unknown as PrismaService;
  return new OpenAiCompatibleProvider(config, prisma);
}

describe('OpenAiCompatibleProvider', () => {
  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  test('mencoba ulang sekali saat provider mengembalikan 502', async () => {
    let calls = 0;
    globalThis.fetch = (async () => {
      calls += 1;
      if (calls === 1) {
        return new Response('bad gateway', { status: 502 });
      }
      return Response.json({ choices: [{ message: { content: 'ok' } }] });
    }) as typeof fetch;

    await expect(provider().complete({ system: 's', user: 'u' })).resolves.toBe('ok');
    expect(calls).toBe(2);
  });

  test('berhenti setelah tiga percobaan saat 502 terus-menerus', async () => {
    let calls = 0;
    globalThis.fetch = (async () => {
      calls += 1;
      return new Response('bad gateway', { status: 502 });
    }) as typeof fetch;

    await expect(provider().complete({ system: 's', user: 'u' })).rejects.toThrow('HTTP 502');
    expect(calls).toBe(3);
  });

  test('tidak mencoba ulang untuk error non-retryable', async () => {
    let calls = 0;
    globalThis.fetch = (async () => {
      calls += 1;
      return new Response('bad request', { status: 400 });
    }) as typeof fetch;

    await expect(provider().complete({ system: 's', user: 'u' })).rejects.toThrow('HTTP 400');
    expect(calls).toBe(1);
  });
});
