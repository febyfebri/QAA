import { Module } from '@nestjs/common';
import { TestRunsController } from './test-runs.controller';
import { TestRunArtifactsService } from './test-run-artifacts.service';
import { TestRunQueueService } from './test-run-queue.service';
import { TestRunsService } from './test-runs.service';

@Module({
  controllers: [TestRunsController],
  providers: [TestRunsService, TestRunQueueService, TestRunArtifactsService],
})
export class TestRunsModule {}
