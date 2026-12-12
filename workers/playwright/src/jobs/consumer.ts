import { Worker } from 'bullmq';
import Redis from 'ioredis';
import { createPrismaClient, type PrismaClient } from '@qa/database';
import { parsePlaywrightJob } from '@qa/shared';
import type { WorkerConfig } from '../config';
import type { Logger } from '../lib/logger';
import { runJob } from '../runner/run-job';
import { toErrorMessage } from '../runner/reporter';
import { markRunFailed, markRunRunning, saveRunResult } from './run-store';

export interface QueueConsumer {
  close(): Promise<void>;
}

function runIdFromPayload(payload: unknown): string | null {
  if (typeof payload !== 'object' || payload === null || !('runId' in payload)) {
    return null;
  }
  const runId = payload.runId;
  return typeof runId === 'string' && runId.length > 0 ? runId : null;
}

export async function startQueueConsumer(
  config: WorkerConfig,
  logger: Logger,
): Promise<QueueConsumer> {
  if (config.redisUrl === null) {
    throw new Error('REDIS_URL wajib diisi untuk mode queue');
  }

  const connection = new Redis(config.redisUrl, {
    maxRetriesPerRequest: null,
  });
  const prisma: PrismaClient | null =
    config.databaseUrl === null ? null : createPrismaClient(config.databaseUrl);

  if (prisma === null) {
    logger.warn('queue.database_disabled', { reason: 'DATABASE_URL tidak diisi' });
  }

  const worker = new Worker(
    config.queueName,
    async (queueJob) => {
      const job = parsePlaywrightJob(queueJob.data);
      await markRunRunning(prisma, job);
      const result = await runJob(job, { config, logger });
      await saveRunResult(prisma, job, result);
      return result;
    },
    {
      connection,
      concurrency: config.concurrency,
    },
  );

  worker.on('completed', (queueJob) => {
    logger.info('queue.completed', { jobId: queueJob.id });
  });

  worker.on('failed', (queueJob, error) => {
    const message = toErrorMessage(error);
    logger.error('queue.failed', { jobId: queueJob?.id, message });

    const runId = runIdFromPayload(queueJob?.data);
    if (runId !== null) {
      void markRunFailed(prisma, runId, message).catch((storeError: unknown) => {
        logger.error('queue.failed_store', { message: toErrorMessage(storeError) });
      });
    }
  });

  worker.on('error', (error) => {
    logger.error('queue.error', { message: toErrorMessage(error) });
  });

  logger.info('queue.started', {
    queue: config.queueName,
    concurrency: config.concurrency,
  });

  return {
    async close(): Promise<void> {
      await worker.close();
      await connection.quit();
      await prisma?.$disconnect();
      logger.info('queue.stopped', { queue: config.queueName });
    },
  };
}
