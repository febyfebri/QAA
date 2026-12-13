import { ApiProperty } from '@nestjs/swagger';

export class AiSettingResponseDto {
  @ApiProperty({ example: 'https://api.openai.com/v1' })
  baseUrl!: string;

  @ApiProperty({ example: 'gpt-4o-mini' })
  model!: string;

  @ApiProperty({ example: true })
  hasApiKey!: boolean;

  @ApiProperty({ nullable: true, example: '••••abcd' })
  apiKeyHint!: string | null;

  @ApiProperty({ enum: ['database', 'environment'], example: 'database' })
  source!: 'database' | 'environment';

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  updatedAt!: Date | null;
}
