import { ApiProperty } from '@nestjs/swagger';
import {
  TEST_RUN_STATUSES,
  TEST_RUN_TRIGGERS,
  TEST_RUN_TYPES,
} from '../test-run.constants';

export class TestRunResultResponseDto {
  @ApiProperty({ example: 'cm9x1abc0000res' })
  id!: string;

  @ApiProperty({ example: 'cm9x1abc0000case' })
  testCaseId!: string;

  @ApiProperty({ example: 'Checkout with saved Visa & 3DS' })
  name!: string;

  @ApiProperty({ example: 'passed' })
  status!: string;

  @ApiProperty({ example: 1234 })
  durationMs!: number;

  @ApiProperty({ nullable: true, example: null })
  error!: string | null;

  @ApiProperty({ type: [String], example: [] })
  artifacts!: string[];

  @ApiProperty({ example: '2026-12-12T10:00:00.000Z' })
  createdAt!: string;
}

export class TestRunResponseDto {
  @ApiProperty({ example: 'cm9x1abc0000run' })
  id!: string;

  @ApiProperty({ example: 'acme-storefront' })
  projectId!: string;

  @ApiProperty({ example: 'Core E-Commerce · 2 cases · Manual' })
  name!: string;

  @ApiProperty({ nullable: true, example: null })
  suiteId!: string | null;

  @ApiProperty({ nullable: true, example: 'Core E-Commerce' })
  suiteName!: string | null;

  @ApiProperty({ nullable: true, example: 'cm9x1abc0000env' })
  environmentId!: string | null;

  @ApiProperty({ nullable: true, example: 'Staging' })
  environmentName!: string | null;

  @ApiProperty({ enum: TEST_RUN_TRIGGERS, example: 'Manual' })
  trigger!: string;

  @ApiProperty({ example: 'Sarah Kim' })
  triggeredBy!: string;

  @ApiProperty({ type: [String], example: ['Chromium'] })
  browsers!: string[];

  @ApiProperty({ enum: TEST_RUN_TYPES, example: 'Mixed' })
  type!: string;

  @ApiProperty({ enum: TEST_RUN_STATUSES, example: 'queued' })
  status!: string;

  @ApiProperty({ nullable: true, example: null })
  error!: string | null;

  @ApiProperty({ example: '2026-12-12T10:00:00.000Z' })
  queuedAt!: string;

  @ApiProperty({ nullable: true, example: null })
  startedAt!: string | null;

  @ApiProperty({ nullable: true, example: null })
  finishedAt!: string | null;

  @ApiProperty({ nullable: true, example: null })
  durationMs!: number | null;

  @ApiProperty({ example: 1 })
  passed!: number;

  @ApiProperty({ example: 0 })
  failed!: number;

  @ApiProperty({ example: 0 })
  skipped!: number;

  @ApiProperty({ type: [String], example: ['cm9x1abc0000case'] })
  testCaseIds!: string[];

  @ApiProperty({ type: [TestRunResultResponseDto] })
  results!: TestRunResultResponseDto[];
}
