import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { TEST_CASE_TYPES } from '../../test-cases/test-case.constants';

export class CreateTestCaseDraftDto {
  @ApiProperty({
    description: 'Permintaan dalam bahasa natural untuk draft test case.',
    example: 'Buat test case API untuk login yang gagal dengan password salah.',
    minLength: 10,
    maxLength: 4000,
  })
  @IsString()
  @MinLength(10)
  @MaxLength(4_000)
  prompt!: string;

  @ApiPropertyOptional({ enum: TEST_CASE_TYPES, description: 'Tipe draft yang diinginkan.' })
  @IsOptional()
  @IsIn(TEST_CASE_TYPES)
  type?: string;

  @ApiPropertyOptional({
    description: 'Konteks tambahan (mis. acceptance criteria). Jangan isi secret.',
    maxLength: 4000,
  })
  @IsOptional()
  @IsString()
  @MaxLength(4_000)
  context?: string;
}
