import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { BROWSERS, DEVICES } from '../environment.constants';
import { EnvironmentCredentialDto } from './environment-credential.dto';
import { EnvironmentVariableDto } from './environment-variable.dto';

export class CreateEnvironmentDto {
  @ApiProperty({ description: 'Nama environment.', example: 'Staging', maxLength: 80 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  name!: string;

  @ApiProperty({
    description: 'Base URL environment (http atau https).',
    example: 'https://staging.example.test',
    maxLength: 2048,
  })
  @IsUrl({ require_tld: false, require_protocol: true, protocols: ['http', 'https'] })
  @MaxLength(2048)
  url!: string;

  @ApiPropertyOptional({
    description: 'Deskripsi singkat.',
    example: 'Pre-production environment for release verification.',
    maxLength: 500,
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @ApiPropertyOptional({
    description: 'Label environment. Default "Custom".',
    example: 'Default',
    maxLength: 40,
  })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  tag?: string;

  @ApiPropertyOptional({
    description: 'Timeout per langkah dalam milidetik. Default 10000.',
    example: 10000,
    minimum: 1000,
    maximum: 120000,
  })
  @IsOptional()
  @IsInt()
  @Min(1000)
  @Max(120000)
  stepTimeout?: number;

  @ApiPropertyOptional({
    description: 'Timeout navigasi dalam milidetik. Default 30000.',
    example: 30000,
    minimum: 1000,
    maximum: 120000,
  })
  @IsOptional()
  @IsInt()
  @Min(1000)
  @Max(120000)
  navTimeout?: number;

  @ApiPropertyOptional({
    description: 'Jumlah retry saat eksekusi. Default 0, maksimal 5.',
    example: 1,
    minimum: 0,
    maximum: 5,
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(5)
  retries?: number;

  @ApiPropertyOptional({
    description: 'Browser target. Default ["Chromium"].',
    enum: [...BROWSERS],
    isArray: true,
    example: ['Chromium', 'Firefox'],
  })
  @IsOptional()
  @IsArray()
  @IsIn(BROWSERS, { each: true })
  browsers?: string[];

  @ApiPropertyOptional({
    description: 'Preset device. Default ["Desktop 1440"].',
    enum: [...DEVICES],
    isArray: true,
    example: ['Desktop 1440', 'Mobile 375'],
  })
  @IsOptional()
  @IsArray()
  @IsIn(DEVICES, { each: true })
  devices?: string[];

  @ApiPropertyOptional({
    description: 'Jalankan browser tanpa UI. Default true.',
    example: true,
  })
  @IsOptional()
  @IsBoolean()
  headless?: boolean;

  @ApiPropertyOptional({
    description: 'Kode hook sebelum seluruh test dijalankan.',
    example: 'export async function setup({ request, baseURL }) {\n  await request.post(`${baseURL}/api/qa/seed`);\n}',
  })
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  setupHook?: string;

  @ApiPropertyOptional({
    description: 'Kode hook setelah seluruh test selesai.',
    example: 'export async function teardown({ request, baseURL }) {\n  await request.delete(`${baseURL}/api/qa/cleanup`);\n}',
  })
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  teardownHook?: string;

  @ApiPropertyOptional({
    description:
      'Daftar environment variable. Saat update, kirim value mask untuk mempertahankan secret lama.',
    type: () => [EnvironmentVariableDto],
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => EnvironmentVariableDto)
  variables?: EnvironmentVariableDto[];

  @ApiPropertyOptional({
    description:
      'Akun QA untuk fixture login. Saat update, sertakan id untuk memperbarui credential lama.',
    type: () => [EnvironmentCredentialDto],
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => EnvironmentCredentialDto)
  credentials?: EnvironmentCredentialDto[];
}
