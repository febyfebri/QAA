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
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { CreateTestCaseDto } from './dto/create-test-case.dto';
import { TestCaseResponseDto } from './dto/test-case-response.dto';
import { UpdateTestCaseDto } from './dto/update-test-case.dto';
import { TestCasesService } from './test-cases.service';

@ApiTags('test-cases')
@Controller('test-cases')
export class TestCasesController {
  constructor(private readonly testCases: TestCasesService) {}

  @Get()
  @ApiOperation({ summary: 'Daftar test case' })
  @ApiQuery({ name: 'q', required: false, description: 'Cari pada key, nama, deskripsi, atau owner' })
  @ApiQuery({ name: 'type', required: false, description: 'Filter tipe (UI/API)' })
  @ApiQuery({ name: 'suiteId', required: false, description: 'Filter test suite' })
  @ApiQuery({ name: 'status', required: false, description: 'Filter status' })
  @ApiQuery({ name: 'priority', required: false, description: 'Filter prioritas' })
  @ApiQuery({ name: 'tag', required: false, description: 'Filter tag' })
  @ApiQuery({ name: 'owner', required: false, description: 'Filter owner' })
  @ApiOkResponse({ type: [TestCaseResponseDto] })
  findAll(
    @Query('q') q?: string,
    @Query('type') type?: string,
    @Query('suiteId') suiteId?: string,
    @Query('status') status?: string,
    @Query('priority') priority?: string,
    @Query('tag') tag?: string,
    @Query('owner') owner?: string,
  ) {
    return this.testCases.findAll({ q, type, suiteId, status, priority, tag, owner });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Detail test case' })
  @ApiOkResponse({ type: TestCaseResponseDto })
  @ApiNotFoundResponse({ description: 'Test case tidak ditemukan' })
  findOne(@Param('id') id: string) {
    return this.testCases.findOne(id);
  }

  @Post()
  @ApiOperation({ summary: 'Buat test case' })
  @ApiBody({
    type: CreateTestCaseDto,
    examples: {
      minimal: {
        summary: 'Wajib saja',
        value: { name: 'Checkout with saved Visa' },
      },
      ui: {
        summary: 'UI test dengan steps',
        value: {
          name: 'Apply promo code SAVE20',
          description: 'Validates promo discount on checkout.',
          type: 'UI',
          suiteId: 'cm9x1abc0000xyz',
          priority: 'High',
          status: 'Draft',
          tags: ['@checkout', '@promo'],
          owner: 'Sarah Kim',
          jiraKey: 'QA-418',
          steps: [
            {
              id: '1',
              action: 'Navigate',
              target: 'https://staging.example.test/checkout',
              value: '',
              expected: 'Checkout page loads',
              enabled: true,
            },
          ],
          settings: { browsers: ['Chromium'], timeoutMs: 30000 },
        },
      },
    },
  })
  @ApiCreatedResponse({ type: TestCaseResponseDto })
  @ApiBadRequestResponse({ description: 'Payload tidak valid' })
  @ApiConflictResponse({ description: 'Key test case sudah dipakai' })
  create(@Body() dto: CreateTestCaseDto) {
    return this.testCases.create(dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Perbarui test case' })
  @ApiBody({ type: UpdateTestCaseDto })
  @ApiOkResponse({ type: TestCaseResponseDto })
  @ApiBadRequestResponse({ description: 'Payload tidak valid' })
  @ApiNotFoundResponse({ description: 'Test case tidak ditemukan' })
  @ApiConflictResponse({ description: 'Key test case sudah dipakai' })
  update(@Param('id') id: string, @Body() dto: UpdateTestCaseDto) {
    return this.testCases.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Hapus test case' })
  @ApiNoContentResponse({ description: 'Test case dihapus' })
  @ApiNotFoundResponse({ description: 'Test case tidak ditemukan' })
  async remove(@Param('id') id: string): Promise<void> {
    await this.testCases.remove(id);
  }
}
