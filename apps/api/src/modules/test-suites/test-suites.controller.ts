import {
  Body,
  Controller,
  Delete,
  Get,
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
import { CreateTestSuiteDto } from './dto/create-test-suite.dto';
import { TestSuiteResponseDto } from './dto/test-suite-response.dto';
import { UpdateTestSuiteDto } from './dto/update-test-suite.dto';
import { TestSuitesService } from './test-suites.service';

@ApiTags('test-suites')
@Controller('test-suites')
export class TestSuitesController {
  constructor(private readonly testSuites: TestSuitesService) {}

  @Get()
  @ApiOperation({ summary: 'Daftar test suite' })
  @ApiQuery({ name: 'q', required: false, description: 'Cari pada nama, deskripsi, atau owner' })
  @ApiQuery({ name: 'owner', required: false, description: 'Filter owner' })
  @ApiQuery({ name: 'tag', required: false, description: 'Filter tag' })
  @ApiQuery({ name: 'status', required: false, description: 'Filter status' })
  @ApiOkResponse({ type: [TestSuiteResponseDto] })
  findAll(
    @Query('q') q?: string,
    @Query('owner') owner?: string,
    @Query('tag') tag?: string,
    @Query('status') status?: string,
  ) {
    return this.testSuites.findAll({ q, owner, tag, status });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Detail test suite' })
  @ApiOkResponse({ type: TestSuiteResponseDto })
  @ApiNotFoundResponse({ description: 'Test suite tidak ditemukan' })
  findOne(@Param('id') id: string) {
    return this.testSuites.findOne(id);
  }

  @Post()
  @ApiOperation({ summary: 'Buat test suite' })
  @ApiBody({
    type: CreateTestSuiteDto,
    examples: {
      minimal: {
        summary: 'Wajib saja',
        value: { name: 'Checkout Smoke' },
      },
      complete: {
        summary: 'Dengan konfigurasi eksekusi dan jadwal',
        value: {
          name: 'Checkout & Payments E2E',
          description: 'Validates cart, promo, and payment confirmation.',
          owner: 'Sarah Kim',
          tags: ['@checkout', '@critical'],
          defaultEnvironment: 'Staging',
          browsers: ['Chromium', 'Firefox'],
          runMode: 'parallel',
          maxWorkers: 4,
          retryCount: 2,
          timeoutSeconds: 120,
          stopOnFailure: false,
          runOnSchedule: true,
          cronPreset: 'daily',
          timezone: 'Asia/Jakarta',
          cronExpression: '0 2 * * *',
          notifyOnFailure: true,
          slackChannel: '#qa-alerts',
          emailRecipients: 'qa-team@acme.io',
        },
      },
    },
  })
  @ApiCreatedResponse({ type: TestSuiteResponseDto })
  @ApiBadRequestResponse({ description: 'Payload tidak valid' })
  create(@Body() dto: CreateTestSuiteDto) {
    return this.testSuites.create(dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Perbarui test suite' })
  @ApiBody({ type: UpdateTestSuiteDto })
  @ApiOkResponse({ type: TestSuiteResponseDto })
  @ApiBadRequestResponse({ description: 'Payload tidak valid' })
  @ApiNotFoundResponse({ description: 'Test suite tidak ditemukan' })
  update(@Param('id') id: string, @Body() dto: UpdateTestSuiteDto) {
    return this.testSuites.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Hapus test suite' })
  @ApiNoContentResponse({ description: 'Test suite dihapus' })
  @ApiNotFoundResponse({ description: 'Test suite tidak ditemukan' })
  async remove(@Param('id') id: string): Promise<void> {
    await this.testSuites.remove(id);
  }
}
