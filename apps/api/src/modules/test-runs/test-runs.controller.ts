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
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { CreateTestRunDto } from './dto/create-test-run.dto';
import { TestRunResponseDto } from './dto/test-run-response.dto';
import { UpdateTestRunDto } from './dto/update-test-run.dto';
import { TestRunsService } from './test-runs.service';

@ApiTags('test-runs')
@Controller('test-runs')
export class TestRunsController {
  constructor(private readonly testRuns: TestRunsService) {}

  @Get()
  @ApiOperation({ summary: 'Daftar test run' })
  @ApiQuery({ name: 'q', required: false, description: 'Cari pada nama, id, atau pemicu run' })
  @ApiQuery({ name: 'status', required: false, description: 'Filter status (queued/running/passed/failed/cancelled)' })
  @ApiQuery({ name: 'suiteId', required: false, description: 'Filter test suite' })
  @ApiQuery({ name: 'environmentId', required: false, description: 'Filter environment' })
  @ApiQuery({ name: 'trigger', required: false, description: 'Filter pemicu (Manual/Schedule/CI/CD/API)' })
  @ApiOkResponse({ type: [TestRunResponseDto] })
  findAll(
    @Query('q') q?: string,
    @Query('status') status?: string,
    @Query('suiteId') suiteId?: string,
    @Query('environmentId') environmentId?: string,
    @Query('trigger') trigger?: string,
  ) {
    return this.testRuns.findAll({ q, status, suiteId, environmentId, trigger });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Detail test run' })
  @ApiOkResponse({ type: TestRunResponseDto })
  @ApiNotFoundResponse({ description: 'Test run tidak ditemukan' })
  findOne(@Param('id') id: string) {
    return this.testRuns.findOne(id);
  }

  @Post()
  @ApiOperation({ summary: 'Buat test run (status queued)' })
  @ApiCreatedResponse({ type: TestRunResponseDto })
  @ApiBadRequestResponse({ description: 'Environment, suite, atau test case tidak valid' })
  create(@Body() dto: CreateTestRunDto) {
    return this.testRuns.create(dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Ubah nama atau status test run' })
  @ApiOkResponse({ type: TestRunResponseDto })
  @ApiNotFoundResponse({ description: 'Test run tidak ditemukan' })
  update(@Param('id') id: string, @Body() dto: UpdateTestRunDto) {
    return this.testRuns.update(id, dto);
  }

  @Post(':id/cancel')
  @HttpCode(200)
  @ApiOperation({ summary: 'Batalkan test run yang masih queued/running' })
  @ApiOkResponse({ type: TestRunResponseDto })
  @ApiNotFoundResponse({ description: 'Test run tidak ditemukan' })
  @ApiConflictResponse({ description: 'Test run sudah selesai' })
  cancel(@Param('id') id: string) {
    return this.testRuns.cancel(id);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Hapus test run' })
  @ApiNoContentResponse({ description: 'Test run dihapus' })
  @ApiNotFoundResponse({ description: 'Test run tidak ditemukan' })
  @ApiConflictResponse({ description: 'Test run sedang berjalan' })
  async remove(@Param('id') id: string): Promise<void> {
    await this.testRuns.remove(id);
  }
}
