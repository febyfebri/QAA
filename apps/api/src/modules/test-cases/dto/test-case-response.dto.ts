import { ApiProperty } from '@nestjs/swagger';
import {
  TEST_CASE_PRIORITIES,
  TEST_CASE_RESULTS,
  TEST_CASE_STATUSES,
  TEST_CASE_TYPES,
  type TestCaseSettings,
} from '../test-case.constants';

export class TestCaseResponseDto {
  @ApiProperty({ example: 'cm9x1abc0000xyz' })
  id!: string;

  @ApiProperty({ example: 'TC-1024' })
  key!: string;

  @ApiProperty({ example: 'Checkout with saved Visa & 3DS' })
  name!: string;

  @ApiProperty({ example: 'Completes 3DS challenge modal.' })
  description!: string;

  @ApiProperty({ enum: TEST_CASE_TYPES, example: 'UI' })
  type!: string;

  @ApiProperty({ nullable: true, example: null })
  suiteId!: string | null;

  @ApiProperty({ enum: TEST_CASE_PRIORITIES, example: 'Critical' })
  priority!: string;

  @ApiProperty({ enum: TEST_CASE_STATUSES, example: 'Ready' })
  status!: string;

  @ApiProperty({ type: [String], example: ['@checkout', '@smoke'] })
  tags!: string[];

  @ApiProperty({ example: 'Sarah Kim' })
  owner!: string;

  @ApiProperty({ example: 'QA-418' })
  jiraKey!: string;

  @ApiProperty({ type: [Object], description: 'Langkah UI.' })
  steps!: Record<string, unknown>[];

  @ApiProperty({ type: [Object], description: 'Langkah API.' })
  apiSteps!: Record<string, unknown>[];

  @ApiProperty({ description: 'Kode Playwright (entry + files).' })
  code!: { entry: string; files: { path: string; content: string }[] };

  @ApiProperty({ type: [Object] })
  dataParameters!: Record<string, string>[];

  @ApiProperty({ type: [String] })
  preconditions!: string[];

  @ApiProperty({ description: 'Pengaturan eksekusi.' })
  settings!: TestCaseSettings;

  @ApiProperty({ enum: TEST_CASE_RESULTS, example: 'Not run' })
  lastResult!: string;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  lastRunAt!: Date | null;

  @ApiProperty({ nullable: true, example: null })
  durationMs!: number | null;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: Date;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt!: Date;
}
