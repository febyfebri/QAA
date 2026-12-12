import { jest } from '@jest/globals';
import { BadGatewayException } from '@nestjs/common';
import type { AiCompletionInput, AiProvider } from './ai.provider';
import { AiService, parseTestCaseDraft } from './ai.service';

describe('parseTestCaseDraft', () => {
  test('mem-parse JSON di dalam code fence dan menormalkan step', () => {
    const draft = parseTestCaseDraft(
      '```json\n{"name":"Login gagal","type":"UI","priority":"High","steps":[{"action":"Navigate","target":"/login"},{"action":"Type","target":"#email","value":"a@b.c"}],"notes":"cek validasi"}\n```',
    );

    expect(draft.name).toBe('Login gagal');
    expect(draft.type).toBe('UI');
    expect(draft.priority).toBe('High');
    expect(draft.steps).toHaveLength(2);
    expect(draft.steps[1]).toMatchObject({ id: '2', action: 'Type', target: '#email' });
    expect(draft.notes).toBe('cek validasi');
  });

  test('menormalkan API steps, expectation, dan extraction', () => {
    const draft = parseTestCaseDraft(
      JSON.stringify({
        type: 'API',
        apiSteps: [
          {
            name: 'Login',
            method: 'POST',
            url: '{{baseUrl}}/login',
            expectations: ['Status code equals 401'],
            extractions: [{ path: '$.error', variable: 'error' }],
          },
        ],
      }),
      'API',
    );

    expect(draft.type).toBe('API');
    expect(draft.apiSteps[0]).toMatchObject({
      method: 'POST',
      url: '{{baseUrl}}/login',
      expectations: [{ text: 'Status code equals 401', actual: 'Pending' }],
      extractions: [{ path: '$.error', variable: 'error' }],
    });
  });

  test('menolak path code yang keluar dari workspace', () => {
    const draft = parseTestCaseDraft(
      JSON.stringify({
        code: {
          entry: '../escape.ts',
          files: [
            { path: '../escape.ts', content: 'x' },
            { path: 'tests/ok.ts', content: 'ok' },
          ],
        },
      }),
    );

    expect(draft.code).toEqual({ entry: 'tests/ok.ts', files: [{ path: 'tests/ok.ts', content: 'ok' }] });
  });

  test('menolak output tanpa langkah valid', () => {
    expect(() => parseTestCaseDraft('{"name":"kosong"}')).toThrow(BadGatewayException);
  });

  test('menolak JSON yang rusak', () => {
    expect(() => parseTestCaseDraft('bukan json')).toThrow(BadGatewayException);
  });
});

describe('AiService', () => {
  const complete = jest.fn<(input: AiCompletionInput) => Promise<string>>();
  const provider: AiProvider = { complete };
  const service = new AiService(provider);

  beforeEach(() => {
    complete.mockReset();
  });

  test('mengirim prompt user tanpa data environment ke provider', async () => {
    complete.mockResolvedValue(
      JSON.stringify({ name: 'Draft', steps: [{ action: 'Navigate', target: '/' }] }),
    );

    const draft = await service.draftTestCase({
      prompt: 'Buat smoke test homepage',
      context: 'AC: halaman tampil',
    });

    expect(draft.name).toBe('Draft');
    const sent = complete.mock.calls[0][0];
    expect(sent.user).toContain('Buat smoke test homepage');
    expect(sent.user).toContain('AC: halaman tampil');
    expect(sent.system).not.toMatch(/baseURL=|password=/i);
  });

  test('meneruskan error provider apa adanya', async () => {
    complete.mockRejectedValue(new Error('AI provider timeout'));

    await expect(service.draftTestCase({ prompt: 'Buat test login' })).rejects.toThrow('AI provider timeout');
  });
});
