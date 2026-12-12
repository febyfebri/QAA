import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import {
  DEFAULT_TIMEOUT_MS,
  TEST_RUN_BROWSERS,
  TEST_RUN_TRIGGERS,
} from '../test-run.constants';

export class CreateTestRunDto {
  @ApiPropertyOptional({ description: 'Nama run. Dibuat otomatis jika kosong.', maxLength: 200 })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  name?: string;

  @ApiPropertyOptional({ description: 'ID proyek.', default: 'acme-storefront', maxLength: 100 })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  projectId?: string;

  @ApiPropertyOptional({ description: 'ID test suite.', nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  suiteId?: string | null;

  @ApiProperty({ description: 'ID environment yang menyediakan baseUrl.' })
  @IsString()
  @MaxLength(100)
  environmentId!: string;

  @ApiProperty({ description: 'TestCase yang dijalankan.', type: [String] })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(100)
  @IsString({ each: true })
  @MaxLength(100, { each: true })
  testCaseIds!: string[];

  @ApiPropertyOptional({ enum: TEST_RUN_TRIGGERS, default: 'Manual' })
  @IsOptional()
  @IsIn(TEST_RUN_TRIGGERS)
  trigger?: string;

  @ApiPropertyOptional({ description: 'Pemicu run.', maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  triggeredBy?: string;

  @ApiPropertyOptional({ enum: TEST_RUN_BROWSERS, type: [String] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(3)
  @IsIn(TEST_RUN_BROWSERS, { each: true })
  browsers?: string[];

  @ApiPropertyOptional({ description: 'Timeout eksekusi (ms).', default: DEFAULT_TIMEOUT_MS, maximum: 600000, minimum: 1000 })
  @IsOptional()
  @IsInt()
  @Min(1_000)
  @Max(600_000)
  timeoutMs?: number;
}
