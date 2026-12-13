import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma/prisma.service';
import { decryptSecret } from '../../lib/secret-cipher';

export interface AiCompletionInput {
  system: string;
  user: string;
  maxTokens?: number;
}

export interface AiProvider {
  complete(input: AiCompletionInput): Promise<string>;
}

const DEFAULT_BASE_URL = 'https://api.openai.com/v1';
const DEFAULT_MODEL = 'gpt-4o-mini';
const REQUEST_TIMEOUT_MS = 60_000;

@Injectable()
export class OpenAiCompatibleProvider implements AiProvider {
  constructor(
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
  ) {}

  async complete({ system, user, maxTokens = 2_500 }: AiCompletionInput): Promise<string> {
    const setting = await this.prisma.aiSetting
      .findUnique({ where: { id: 'default' } })
      .catch(() => null);

    let apiKey = this.config.get<string>('AI_API_KEY')?.trim() ?? '';
    if (setting?.apiKey) {
      try {
        apiKey = decryptSecret(setting.apiKey);
      } catch {
        throw new ServiceUnavailableException(
          'API key AI tidak dapat didekripsi; simpan ulang key di halaman Settings.',
        );
      }
    }
    if (!apiKey) {
      throw new ServiceUnavailableException(
        'AI belum dikonfigurasi: isi API key di Settings atau AI_API_KEY di apps/api/.env',
      );
    }

    const baseUrl = (setting?.baseUrl || this.config.get<string>('AI_BASE_URL')?.trim() || DEFAULT_BASE_URL).replace(/\/+$/, '');
    const model = setting?.model || this.config.get<string>('AI_MODEL')?.trim() || DEFAULT_MODEL;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    const retryable = new Set([429, 502, 503, 504]);
    const body = JSON.stringify({
      model,
      temperature: 0.2,
      max_tokens: maxTokens,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
    });

    try {
      const maxAttempts = 3;
      let response: Response | null = null;
      for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
        response = await fetch(`${baseUrl}/chat/completions`, {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            authorization: `Bearer ${apiKey}`,
          },
          body,
          signal: controller.signal,
        });
        if (response.ok || !retryable.has(response.status) || attempt === maxAttempts - 1) {
          break;
        }
        await new Promise((resolve) => setTimeout(resolve, 500 * 2 ** attempt));
      }

      if (!response || !response.ok) {
        throw new ServiceUnavailableException(
          `AI provider gagal (HTTP ${response?.status ?? 'tidak diketahui'})`,
        );
      }

      const data = (await response.json()) as {
        choices?: { message?: { content?: unknown } }[];
      };
      const content = data.choices?.[0]?.message?.content;
      if (typeof content !== 'string' || content.trim().length === 0) {
        throw new ServiceUnavailableException('AI provider mengembalikan respons kosong');
      }
      return content;
    } catch (error) {
      if (error instanceof ServiceUnavailableException) {
        throw error;
      }
      const message =
        error instanceof Error && error.name === 'AbortError'
          ? 'AI provider timeout'
          : 'AI provider tidak dapat dihubungi';
      throw new ServiceUnavailableException(message);
    } finally {
      clearTimeout(timer);
    }
  }
}
