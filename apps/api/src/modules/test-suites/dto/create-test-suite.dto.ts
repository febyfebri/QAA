import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import {
  TEST_SUITE_BROWSERS,
  TEST_SUITE_ENVIRONMENTS,
  TEST_SUITE_RUN_MODES,
} from '../test-suite.constants';

export class CreateTestSuiteDto {
  @ApiProperty({ description: 'Nama test suite.', example: 'Checkout & Payments E2E', maxLength: 120 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name!: string;

  @ApiPropertyOptional({ description: 'Deskripsi suite.', maxLength: 1000 })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;

  @ApiPropertyOptional({ description: 'ID parent suite.', nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  parentSuiteId?: string | null;

  @ApiPropertyOptional({ description: 'Pemilik suite.', example: 'Sarah Kim', maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  owner?: string;

  @ApiPropertyOptional({ description: 'Tag suite.', type: [String], example: ['@checkout', '@critical'] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  @MaxLength(40, { each: true })
  tags?: string[];

  @ApiPropertyOptional({ enum: TEST_SUITE_ENVIRONMENTS, example: 'Staging' })
  @IsOptional()
  @IsIn(TEST_SUITE_ENVIRONMENTS)
  defaultEnvironment?: string;

  @ApiPropertyOptional({ enum: TEST_SUITE_BROWSERS, isArray: true, example: ['Chromium', 'Firefox'] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(TEST_SUITE_BROWSERS.length)
  @IsIn(TEST_SUITE_BROWSERS, { each: true })
  browsers?: string[];

  @ApiPropertyOptional({ enum: TEST_SUITE_RUN_MODES, example: 'parallel' })
  @IsOptional()
  @IsIn(TEST_SUITE_RUN_MODES)
  runMode?: string;

  @ApiPropertyOptional({ description: 'Worker paralel maksimum.', minimum: 1, maximum: 32, example: 4 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(32)
  maxWorkers?: number;

  @ApiPropertyOptional({ description: 'Jumlah retry.', minimum: 0, maximum: 5, example: 2 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(5)
  retryCount?: number;

  @ApiPropertyOptional({ description: 'Timeout suite dalam detik.', minimum: 10, maximum: 3600, example: 120 })
  @IsOptional()
  @IsInt()
  @Min(10)
  @Max(3600)
  timeoutSeconds?: number;

  @ApiPropertyOptional({ description: 'Hentikan run saat test pertama gagal.', example: false })
  @IsOptional()
  @IsBoolean()
  stopOnFailure?: boolean;

  @ApiPropertyOptional({ description: 'Aktifkan jadwal cron.', example: true })
  @IsOptional()
  @IsBoolean()
  runOnSchedule?: boolean;

  @ApiPropertyOptional({ description: 'Preset jadwal.', example: 'daily', maxLength: 40 })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  cronPreset?: string;

  @ApiPropertyOptional({ description: 'Timezone jadwal.', example: 'Asia/Jakarta', maxLength: 80 })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  timezone?: string;

  @ApiPropertyOptional({ description: 'Ekspresi cron.', example: '0 2 * * *', maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  cronExpression?: string;

  @ApiPropertyOptional({ description: 'Kirim notifikasi saat gagal.', example: true })
  @IsOptional()
  @IsBoolean()
  notifyOnFailure?: boolean;

  @ApiPropertyOptional({ description: 'Channel Slack.', example: '#qa-alerts', maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  slackChannel?: string;

  @ApiPropertyOptional({ description: 'Penerima email, dipisah koma.', maxLength: 1000 })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  emailRecipients?: string;
}
