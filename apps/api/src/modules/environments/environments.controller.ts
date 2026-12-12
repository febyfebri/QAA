import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBody,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { CreateEnvironmentDto } from './dto/create-environment.dto';
import {
  EnvironmentConnectionResponseDto,
  EnvironmentResponseDto,
  EnvironmentVariableValueResponseDto,
} from './dto/environment-response.dto';
import { UpdateEnvironmentDto } from './dto/update-environment.dto';
import { SECRET_MASK } from './environment.constants';
import { EnvironmentsService } from './environments.service';

@ApiTags('environments')
@Controller('environments')
export class EnvironmentsController {
  constructor(private readonly environments: EnvironmentsService) {}

  @Get()
  @ApiOperation({ summary: 'Daftar environment' })
  @ApiQuery({ name: 'q', required: false, description: 'Cari berdasarkan nama, URL, atau tag' })
  @ApiOkResponse({ type: [EnvironmentResponseDto] })
  findAll(@Query('q') query?: string) {
    return this.environments.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Detail environment' })
  @ApiOkResponse({ type: EnvironmentResponseDto })
  @ApiNotFoundResponse({ description: 'Environment tidak ditemukan' })
  findOne(@Param('id') id: string) {
    return this.environments.findOne(id);
  }

  @Get(':id/variables/:variableId/reveal')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Ambil nilai variable (secret didekripsi)' })
  @ApiOkResponse({ type: EnvironmentVariableValueResponseDto })
  @ApiNotFoundResponse({ description: 'Environment atau variable tidak ditemukan' })
  revealVariable(@Param('id') id: string, @Param('variableId') variableId: string) {
    return this.environments.revealVariable(id, variableId);
  }

  @Post(':id/test-connection')
  @ApiOperation({ summary: 'Cek koneksi ke environment' })
  @ApiOkResponse({ type: EnvironmentConnectionResponseDto })
  @ApiNotFoundResponse({ description: 'Environment tidak ditemukan' })
  @ApiBadRequestResponse({ description: 'URL environment tidak valid' })
  testConnection(@Param('id') id: string) {
    return this.environments.testConnection(id);
  }

  @Post()
  @ApiOperation({ summary: 'Buat environment' })
  @ApiBody({
    type: CreateEnvironmentDto,
    examples: {
      minimal: {
        summary: 'Wajib saja (name, url)',
        value: {
          name: 'Staging',
          url: 'https://staging.example.test',
        },
      },
      complete: {
        summary: 'Semua field, termasuk opsional',
        value: {
          name: 'Staging',
          url: 'https://staging.example.test',
          description: 'Pre-production environment for release verification.',
          tag: 'Default',
          stepTimeout: 10000,
          navTimeout: 30000,
          retries: 1,
          browsers: ['Chromium', 'Firefox'],
          devices: ['Desktop 1440', 'Mobile 375'],
          headless: true,
          setupHook: "export async function setup({ request, baseURL }) {\n  await request.post(`${baseURL}/api/qa/seed`);\n}",
          teardownHook: "export async function teardown({ request, baseURL }) {\n  await request.delete(`${baseURL}/api/qa/cleanup`);\n}",
          variables: [
            {
              key: 'API_BASE_URL',
              value: 'https://staging.example.test/api',
              type: 'plain',
              scope: 'Global',
            },
            {
              key: 'API_TOKEN',
              value: 'synthetic-secret-value',
              type: 'secret',
              scope: 'Auth',
            },
          ],
          credentials: [
            {
              role: 'Admin',
              username: 'qa.admin@example.test',
              password: 'synthetic-password',
            },
          ],
        },
      },
    },
  })
  @ApiCreatedResponse({ type: EnvironmentResponseDto })
  @ApiBadRequestResponse({ description: 'Payload tidak valid' })
  create(@Body() dto: CreateEnvironmentDto) {
    return this.environments.create(dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Perbarui environment dan sinkronkan variable/credential' })
  @ApiBody({
    type: UpdateEnvironmentDto,
    examples: {
      general: {
        summary: 'Ubah field umum saja',
        value: { name: 'Staging Updated', retries: 2, headless: false },
      },
      variables: {
        summary: 'Ganti variable; kirim mask untuk mempertahankan secret lama',
        value: {
          variables: [
            {
              key: 'API_TOKEN',
              value: SECRET_MASK,
              type: 'secret',
              scope: 'Auth',
            },
            {
              key: 'FEATURE_FLAG',
              value: 'true',
              type: 'plain',
            },
          ],
        },
      },
      credentials: {
        summary: 'Perbarui credential (id wajib untuk data lama)',
        value: {
          credentials: [
            {
              id: 'cm9x1abc0000xyz',
              role: 'Admin',
              username: 'qa.admin@example.test',
              password: SECRET_MASK,
            },
          ],
        },
      },
    },
  })
  @ApiOkResponse({ type: EnvironmentResponseDto })
  @ApiBadRequestResponse({ description: 'Payload tidak valid' })
  @ApiNotFoundResponse({ description: 'Environment tidak ditemukan' })
  update(@Param('id') id: string, @Body() dto: UpdateEnvironmentDto) {
    return this.environments.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Hapus environment' })
  @ApiNoContentResponse({ description: 'Environment dihapus' })
  @ApiNotFoundResponse({ description: 'Environment tidak ditemukan' })
  async remove(@Param('id') id: string): Promise<void> {
    await this.environments.remove(id);
  }
}
