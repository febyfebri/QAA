import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';

export class EnvironmentCredentialDto {
  @ApiPropertyOptional({
    description:
      'ID credential yang sudah ada. Wajib saat memperbarui credential lama, kosongkan untuk membuat baru.',
    example: 'cm9x1abc0000xyz',
  })
  @IsOptional()
  @IsString()
  id?: string;

  @ApiProperty({ description: 'Peran akun QA.', example: 'Admin', maxLength: 120 })
  @IsString()
  @MaxLength(120)
  role!: string;

  @ApiProperty({
    description: 'Username atau email akun.',
    example: 'qa.admin@example.test',
    maxLength: 200,
  })
  @IsString()
  @MaxLength(200)
  username!: string;

  @ApiProperty({
    description:
      'Password akun. Disimpan terenkripsi dan selalu dimask di respons. Saat update, kirim mask untuk mempertahankan password lama.',
    example: 'synthetic-password',
    maxLength: 4000,
  })
  @IsString()
  @MaxLength(4000)
  password!: string;
}
