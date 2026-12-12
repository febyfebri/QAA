import { ApiProperty } from '@nestjs/swagger';
import { SECRET_MASK } from '../environment.constants';

export class EnvironmentVariableResponseDto {
  @ApiProperty({ example: 'cm9x1abc0000xyz' })
  id!: string;

  @ApiProperty({ example: 'API_TOKEN' })
  key!: string;

  @ApiProperty({
    description: 'Nilai asli untuk type plain, selalu dimask untuk secret.',
    example: SECRET_MASK,
  })
  value!: string;

  @ApiProperty({ enum: ['plain', 'secret'], example: 'secret' })
  type!: string;

  @ApiProperty({ example: 'Auth' })
  scope!: string;
}

export class EnvironmentCredentialResponseDto {
  @ApiProperty({ example: 'cm9x1abc0000xyz' })
  id!: string;

  @ApiProperty({ example: 'Admin' })
  role!: string;

  @ApiProperty({ example: 'qa.admin@example.test' })
  username!: string;

  @ApiProperty({ description: 'Selalu dimask.', example: SECRET_MASK })
  password!: string;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    example: null,
  })
  lastUsed!: Date | null;
}

export class EnvironmentResponseDto {
  @ApiProperty({ example: 'cm9x1abc0000xyz' })
  id!: string;

  @ApiProperty({ example: 'Staging' })
  name!: string;

  @ApiProperty({ example: 'https://staging.example.test' })
  url!: string;

  @ApiProperty({ example: 'Pre-production environment.' })
  description!: string;

  @ApiProperty({ example: 'Default' })
  tag!: string;

  @ApiProperty({ example: 10000 })
  stepTimeout!: number;

  @ApiProperty({ example: 30000 })
  navTimeout!: number;

  @ApiProperty({ example: 1 })
  retries!: number;

  @ApiProperty({ type: [String], example: ['Chromium', 'Firefox'] })
  browsers!: string[];

  @ApiProperty({ type: [String], example: ['Desktop 1440'] })
  devices!: string[];

  @ApiProperty({ example: true })
  headless!: boolean;

  @ApiProperty({ example: 'export async function setup() {}' })
  setupHook!: string;

  @ApiProperty({ example: 'export async function teardown() {}' })
  teardownHook!: string;

  @ApiProperty({ enum: ['Online', 'Degraded', 'Offline'], nullable: true, example: null })
  lastStatus!: string | null;

  @ApiProperty({ nullable: true, example: null })
  lastStatusText!: string | null;

  @ApiProperty({ nullable: true, example: null })
  lastLatencyMs!: number | null;

  @ApiProperty({ type: String, format: 'date-time', nullable: true, example: null })
  lastCheckedAt!: Date | null;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: Date;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt!: Date;

  @ApiProperty({ type: [EnvironmentVariableResponseDto] })
  variables!: EnvironmentVariableResponseDto[];

  @ApiProperty({ type: [EnvironmentCredentialResponseDto] })
  credentials!: EnvironmentCredentialResponseDto[];
}

export class EnvironmentConnectionResponseDto {
  @ApiProperty({ enum: ['Online', 'Degraded', 'Offline'], example: 'Online' })
  status!: 'Online' | 'Degraded' | 'Offline';

  @ApiProperty({ example: 'Online (42ms)' })
  statusText!: string;

  @ApiProperty({ nullable: true, example: 42 })
  latencyMs!: number | null;

  @ApiProperty({ type: String, format: 'date-time' })
  checkedAt!: Date;
}

export class EnvironmentVariableValueResponseDto {
  @ApiProperty({ example: 'cm9x1abc0000xyz' })
  id!: string;

  @ApiProperty({ example: 'API_TOKEN' })
  key!: string;

  @ApiProperty({ description: 'Nilai asli; secret sudah didekripsi.', example: 'synthetic-secret-value' })
  value!: string;
}
