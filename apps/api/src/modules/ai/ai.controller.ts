import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import {
  ApiBadGatewayResponse,
  ApiOkResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
} from '@nestjs/swagger';
import { AiRateLimitGuard } from './ai-rate-limit.guard';
import { AiService } from './ai.service';
import { CreateTestCaseDraftDto } from './dto/create-test-case-draft.dto';

@ApiTags('ai')
@UseGuards(AiRateLimitGuard)
@Controller('ai')
export class AiController {
  constructor(private readonly ai: AiService) {}

  @Post('test-case-drafts')
  @ApiOperation({ summary: 'Buat draft test case dengan AI (tidak disimpan otomatis)' })
  @ApiOkResponse({ description: 'Draft test case yang harus direview manusia sebelum disimpan.' })
  @ApiBadGatewayResponse({ description: 'AI mengembalikan output yang tidak valid' })
  @ApiServiceUnavailableResponse({ description: 'AI belum dikonfigurasi atau provider gagal' })
  createDraft(@Body() dto: CreateTestCaseDraftDto) {
    return this.ai.draftTestCase(dto);
  }
}
