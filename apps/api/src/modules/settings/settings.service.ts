import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { decryptSecret, encryptSecret } from '../../lib/secret-cipher';
import { AiSettingResponseDto } from './dto/ai-setting-response.dto';
import { UpdateAiSettingDto } from './dto/update-ai-setting.dto';

const AI_SETTING_ID = 'default';
const DEFAULT_BASE_URL = 'https://api.openai.com/v1';
const DEFAULT_MODEL = 'gpt-4o-mini';

export function maskApiKey(key: string): string {
  const trimmed = key.trim();
  if (trimmed.length === 0) {
    return '';
  }
  return `••••${trimmed.slice(-4)}`;
}

function normalizeBaseUrl(value: string): string {
  const trimmed = value.trim();
  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    throw new BadRequestException('baseUrl AI harus URL yang valid');
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new BadRequestException('baseUrl AI hanya mendukung http atau https');
  }
  if (url.username.length > 0 || url.password.length > 0) {
    throw new BadRequestException('baseUrl AI tidak boleh berisi kredensial');
  }
  return trimmed.replace(/\/+$/, '');
}

@Injectable()
export class SettingsService {
  constructor(private readonly prisma: PrismaService) {}

  async getAiSetting(): Promise<AiSettingResponseDto> {
    const setting = await this.prisma.aiSetting.findUnique({ where: { id: AI_SETTING_ID } });
    const envKey = process.env['AI_API_KEY']?.trim() ?? '';

    let hint: string | null = null;
    if (setting?.apiKey) {
      try {
        hint = maskApiKey(decryptSecret(setting.apiKey));
      } catch {
        hint = '••••';
      }
    } else if (envKey.length > 0) {
      hint = maskApiKey(envKey);
    }

    return {
      baseUrl: setting?.baseUrl || process.env['AI_BASE_URL']?.trim() || DEFAULT_BASE_URL,
      model: setting?.model || process.env['AI_MODEL']?.trim() || DEFAULT_MODEL,
      hasApiKey: Boolean(setting?.apiKey || envKey),
      apiKeyHint: hint,
      source: setting ? 'database' : 'environment',
      updatedAt: setting?.updatedAt ?? null,
    };
  }

  async updateAiSetting(dto: UpdateAiSettingDto): Promise<AiSettingResponseDto> {
    const data: { baseUrl?: string; model?: string; apiKey?: string } = {};
    if (dto.baseUrl !== undefined) {
      data.baseUrl = normalizeBaseUrl(dto.baseUrl);
    }
    if (dto.model !== undefined) {
      const model = dto.model.trim();
      if (model.length === 0) {
        throw new BadRequestException('model AI tidak boleh kosong');
      }
      data.model = model;
    }
    if (dto.clearApiKey === true) {
      data.apiKey = '';
    } else if (dto.apiKey !== undefined && dto.apiKey.trim().length > 0) {
      data.apiKey = encryptSecret(dto.apiKey.trim());
    }

    await this.prisma.aiSetting.upsert({
      where: { id: AI_SETTING_ID },
      create: {
        id: AI_SETTING_ID,
        baseUrl: data.baseUrl ?? DEFAULT_BASE_URL,
        model: data.model ?? DEFAULT_MODEL,
        apiKey: data.apiKey ?? '',
      },
      update: data,
    });
    return this.getAiSetting();
  }
}
