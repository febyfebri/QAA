import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';

export class TestCaseCodeFileDto {
  @ApiProperty({ description: 'Path relatif file.', example: 'tests/checkout.spec.ts', maxLength: 200 })
  @IsString()
  @MaxLength(200)
  path!: string;

  @ApiProperty({ description: 'Isi file.', maxLength: 200000 })
  @IsString()
  @MaxLength(200_000)
  content!: string;
}

export class TestCaseCodeDto {
  @ApiProperty({ description: 'File entry yang dieksekusi.', example: 'tests/checkout.spec.ts', maxLength: 200 })
  @IsString()
  @MaxLength(200)
  entry!: string;

  @ApiProperty({ type: [TestCaseCodeFileDto], maxItems: 20 })
  @IsArray()
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => TestCaseCodeFileDto)
  files!: TestCaseCodeFileDto[];
}
