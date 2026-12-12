import { Module } from '@nestjs/common';
import { AiController } from './ai.controller';
import { OpenAiCompatibleProvider } from './ai.provider';
import { AiService } from './ai.service';

@Module({
  controllers: [AiController],
  providers: [
    AiService,
    { provide: 'AI_PROVIDER', useClass: OpenAiCompatibleProvider },
  ],
})
export class AiModule {}
