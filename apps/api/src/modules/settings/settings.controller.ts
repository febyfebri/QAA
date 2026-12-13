import { Body, Controller, Get, Put } from '@nestjs/common';
import { ApiBadRequestResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AiSettingResponseDto } from './dto/ai-setting-response.dto';
import { UpdateAiSettingDto } from './dto/update-ai-setting.dto';
import { SettingsService } from './settings.service';

@ApiTags('settings')
@Controller('settings')
export class SettingsController {
  constructor(private readonly settings: SettingsService) {}

  @Get('ai')
  @ApiOperation({ summary: 'Konfigurasi AI (API key dimask)' })
  @ApiOkResponse({ type: AiSettingResponseDto })
  getAiSetting() {
    return this.settings.getAiSetting();
  }

  @Put('ai')
  @ApiOperation({ summary: 'Simpan konfigurasi AI' })
  @ApiOkResponse({ type: AiSettingResponseDto })
  @ApiBadRequestResponse({ description: 'baseUrl atau model tidak valid' })
  updateAiSetting(@Body() dto: UpdateAiSettingDto) {
    return this.settings.updateAiSetting(dto);
  }
}
