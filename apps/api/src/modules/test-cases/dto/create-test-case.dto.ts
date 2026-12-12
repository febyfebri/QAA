import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import {
  TEST_CASE_PRIORITIES,
  TEST_CASE_STATUSES,
  TEST_CASE_TYPES,
  type TestCaseSettings,
} from '../test-case.constants';
import { TestCaseCodeDto } from './test-case-code.dto';

export class CreateTestCaseDto {
  @ApiPropertyOptional({ description: 'Kode tampilan. Dibuat otomatis jika kosong.', example: 'TC-1024', maxLength: 40 })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  key?: string;

  @ApiProperty({ description: 'Judul test case.', example: 'Checkout with saved Visa & 3DS', maxLength: 200 })
  @IsString()
  @MaxLength(200)
  name!: string;

  @ApiPropertyOptional({ description: 'Deskripsi test case.', maxLength: 2000 })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @ApiPropertyOptional({ enum: TEST_CASE_TYPES, example: 'UI' })
  @IsOptional()
  @IsIn(TEST_CASE_TYPES)
  type?: string;

  @ApiPropertyOptional({ description: 'ID test suite.', nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  suiteId?: string | null;

  @ApiPropertyOptional({ enum: TEST_CASE_PRIORITIES, example: 'High' })
  @IsOptional()
  @IsIn(TEST_CASE_PRIORITIES)
  priority?: string;

  @ApiPropertyOptional({ enum: TEST_CASE_STATUSES, example: 'Draft' })
  @IsOptional()
  @IsIn(TEST_CASE_STATUSES)
  status?: string;

  @ApiPropertyOptional({ type: [String], example: ['@checkout', '@smoke'] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  @MaxLength(40, { each: true })
  tags?: string[];

  @ApiPropertyOptional({ example: 'Sarah Kim', maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  owner?: string;

  @ApiPropertyOptional({ example: 'QA-418', maxLength: 60 })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  jiraKey?: string;

  @ApiPropertyOptional({ description: 'Langkah UI.', type: [Object] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(200)
  @IsObject({ each: true })
  steps?: Record<string, unknown>[];

  @ApiPropertyOptional({ description: 'Langkah API.', type: [Object] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(100)
  @IsObject({ each: true })
  apiSteps?: Record<string, unknown>[];

  @ApiPropertyOptional({ description: 'Kode Playwright (entry + files).', type: TestCaseCodeDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => TestCaseCodeDto)
  code?: TestCaseCodeDto;

  @ApiPropertyOptional({ description: 'Data-driven parameters.', type: [Object] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(100)
  @IsObject({ each: true })
  dataParameters?: Record<string, string>[];

  @ApiPropertyOptional({ description: 'Preconditions.', type: [String] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(100)
  @IsString({ each: true })
  @MaxLength(500, { each: true })
  preconditions?: string[];

  @ApiPropertyOptional({ description: 'Pengaturan eksekusi.' })
  @IsOptional()
  @IsObject()
  settings?: Partial<TestCaseSettings>;
}
