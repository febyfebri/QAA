import { Module } from '@nestjs/common';
import { AiController } from './ai.controller';
import { AiRateLimitGuard } from './ai-rate-limit.guard';
import { OpenAiCompatibleProvider } from './ai.provider';
import { AiService } from './ai.service';

@Module({
  controllers: [AiController],
  providers: [
    AiService,
    AiRateLimitGuard,
    { provide: 'AI_PROVIDER', useClass: OpenAiCompatibleProvider },
  ],
})
export class AiModule {}
