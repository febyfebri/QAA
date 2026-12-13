import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateAiSettingDto {
  @ApiPropertyOptional({ description: 'Base URL provider OpenAI-compatible.', example: 'https://api.openai.com/v1', maxLength: 500 })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  baseUrl?: string;

  @ApiPropertyOptional({ description: 'Nama model.', example: 'gpt-4o-mini', maxLength: 100 })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  model?: string;

  @ApiPropertyOptional({ description: 'API key baru. Kosongkan untuk mempertahankan key lama.', maxLength: 500 })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  apiKey?: string;

  @ApiPropertyOptional({ description: 'Hapus API key yang tersimpan.' })
  @IsOptional()
  @IsBoolean()
  clearApiKey?: boolean;
}
