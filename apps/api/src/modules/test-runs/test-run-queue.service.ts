import { Injectable, Logger, type OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Queue } from 'bullmq';
import Redis from 'ioredis';

export interface QueueJob {
  name: string;
  data: unknown;
}

@Injectable()
export class TestRunQueueService implements OnModuleDestroy {
  private readonly logger = new Logger(TestRunQueueService.name);
  private readonly connection: Redis | null;
  private readonly queue: Queue | null;

  constructor(config: ConfigService) {
    const redisUrl = config.get<string>('REDIS_URL')?.trim();
    if (!redisUrl) {
      this.connection = null;
      this.queue = null;
      return;
    }

    this.connection = new Redis(redisUrl, { maxRetriesPerRequest: null });
    this.queue = new Queue(config.get<string>('QUEUE_NAME')?.trim() || 'playwright-runs', {
      connection: this.connection,
    });
  }

  get enabled(): boolean {
    return this.queue !== null;
  }

  async enqueue(runId: string, jobs: QueueJob[]): Promise<boolean> {
    if (this.queue === null) {
      this.logger.warn('REDIS_URL tidak diisi; run tetap queued tanpa dieksekusi', { runId });
      return false;
    }

    for (const job of jobs) {
      await this.queue.add(job.name, job.data, {
        jobId: `${runId}-${job.name}`,
        removeOnComplete: 100,
        removeOnFail: 500,
      });
    }
    return true;
  }

  async onModuleDestroy(): Promise<void> {
    await this.queue?.close();
    await this.connection?.quit();
  }
}
