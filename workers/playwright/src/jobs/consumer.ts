import { Worker } from 'bullmq';
import Redis from 'ioredis';
import { createPrismaClient, type PrismaClient } from '@qa/database';
import { parseApiRunJob, parseCodeRunJob, parsePlaywrightJob } from '@qa/shared';
import type { WorkerConfig } from '../config';
import type { Logger } from '../lib/logger';
import { runApiJob } from '../runner/run-api-job';
import { runCodeJob } from '../runner/run-code-job';
import { runJob } from '../runner/run-job';
import { createJobResult, toErrorMessage } from '../runner/reporter';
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

function jobKind(payload: unknown): 'api' | 'code' | null {
  if (typeof payload !== 'object' || payload === null) {
    return null;
  }
  const kind = (payload as { kind?: unknown }).kind;
  return kind === 'api' || kind === 'code' ? kind : null;
}

async function loadSecretVariables(
  prisma: PrismaClient | null,
  environmentId: string,
): Promise<{ key: string; value: string }[]> {
  if (prisma === null) {
    return [];
  }
  const variables = await prisma.environmentVariable.findMany({
    where: { environmentId, type: 'secret' },
  });
  return variables.map((variable) => ({ key: variable.key, value: variable.value }));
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
      const kind = jobKind(queueJob.data);
      if (kind === 'api') {
        const apiJob = parseApiRunJob(queueJob.data);
        await markRunRunning(prisma, apiJob);
        const secretVariables = await loadSecretVariables(prisma, apiJob.environment.id);
        const startedAt = new Date();
        const tests = await runApiJob(apiJob, { logger, secretVariables });
        const result = createJobResult(apiJob.runId, startedAt, tests);
        await saveRunResult(prisma, apiJob.runId, result);
        return result;
      }
      if (kind === 'code') {
        const codeJob = parseCodeRunJob(queueJob.data);
        await markRunRunning(prisma, codeJob);
        const secretVariables = await loadSecretVariables(prisma, codeJob.environment.id);
        const startedAt = new Date();
        const test = await runCodeJob(codeJob, {
          logger,
          workspaceRoot: config.workspaceRoot,
          secretVariables,
        });
        const result = createJobResult(codeJob.runId, startedAt, [test]);
        await saveRunResult(prisma, codeJob.runId, result);
        return result;
      }

      const job = parsePlaywrightJob(queueJob.data);
      await markRunRunning(prisma, job);
      const result = await runJob(job, { config, logger });
      await saveRunResult(prisma, job.runId, result);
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
