import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { TEST_RUN_STATUSES } from '../test-run.constants';

export class UpdateTestRunDto {
  @ApiPropertyOptional({ description: 'Nama run.', maxLength: 200 })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  name?: string;

  @ApiPropertyOptional({ enum: TEST_RUN_STATUSES })
  @IsOptional()
  @IsIn(TEST_RUN_STATUSES)
  status?: string;
}
