import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, Matches, MaxLength } from 'class-validator';
import { VARIABLE_TYPES, type VariableType } from '../environment.constants';

export class EnvironmentVariableDto {
  @ApiProperty({
    description: 'Nama variable: huruf, angka, dan underscore.',
    example: 'API_TOKEN',
    maxLength: 120,
  })
  @IsString()
  @Matches(/^[A-Za-z_][A-Za-z0-9_]*$/, {
    message: 'key must contain only letters, numbers, and underscores',
  })
  @MaxLength(120)
  key!: string;

  @ApiProperty({
    description:
      'Nilai variable. Untuk type "secret", nilai disimpan terenkripsi dan dimask di respons.',
    example: 'synthetic-secret-value',
    maxLength: 4000,
  })
  @IsString()
  @MaxLength(4000)
  value!: string;

  @ApiProperty({
    description: '"plain" disimpan apa adanya, "secret" dienkripsi.',
    enum: [...VARIABLE_TYPES],
    example: 'secret',
  })
  @IsIn(VARIABLE_TYPES)
  type!: VariableType;

  @ApiPropertyOptional({
    description: 'Cakupan pemakaian variable. Default "Global".',
    example: 'Auth',
    maxLength: 80,
  })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  scope?: string;
}
