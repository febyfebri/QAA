import { ApiProperty } from '@nestjs/swagger';
import {
  TEST_SUITE_BROWSERS,
  TEST_SUITE_ENVIRONMENTS,
  TEST_SUITE_RUN_MODES,
  TEST_SUITE_STATUSES,
} from '../test-suite.constants';

export class TestSuiteResponseDto {
  @ApiProperty({ example: 'cm9x1abc0000xyz' })
  id!: string;

  @ApiProperty({ example: 'Checkout & Payments E2E' })
  name!: string;

  @ApiProperty({ example: 'Validates cart updates and payment confirmation.' })
  description!: string;

  @ApiProperty({ nullable: true, example: null })
  parentSuiteId!: string | null;

  @ApiProperty({ example: 'Sarah Kim' })
  owner!: string;

  @ApiProperty({ type: [String], example: ['@checkout', '@critical'] })
  tags!: string[];

  @ApiProperty({ enum: TEST_SUITE_ENVIRONMENTS, example: 'Staging' })
  defaultEnvironment!: string;

  @ApiProperty({ enum: TEST_SUITE_BROWSERS, isArray: true, example: ['Chromium', 'Firefox'] })
  browsers!: string[];

  @ApiProperty({ enum: TEST_SUITE_RUN_MODES, example: 'parallel' })
  runMode!: string;

  @ApiProperty({ example: 4 })
  maxWorkers!: number;

  @ApiProperty({ example: 2 })
  retryCount!: number;

  @ApiProperty({ example: 120 })
  timeoutSeconds!: number;

  @ApiProperty({ example: false })
  stopOnFailure!: boolean;

  @ApiProperty({ example: true })
  runOnSchedule!: boolean;

  @ApiProperty({ example: 'daily' })
  cronPreset!: string;

  @ApiProperty({ example: 'Asia/Jakarta' })
  timezone!: string;

  @ApiProperty({ example: '0 2 * * *' })
  cronExpression!: string;

  @ApiProperty({ example: true })
  notifyOnFailure!: boolean;

  @ApiProperty({ example: '#qa-alerts' })
  slackChannel!: string;

  @ApiProperty({ example: 'qa-team@acme.io' })
  emailRecipients!: string;

  @ApiProperty({ enum: TEST_SUITE_STATUSES, example: 'Passed' })
  status!: string;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: Date;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt!: Date;
}
