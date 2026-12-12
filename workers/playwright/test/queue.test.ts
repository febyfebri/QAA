import { Queue } from 'bullmq';
import Redis from 'ioredis';
import { test } from 'bun:test';
import { createPrismaClient } from '@qa/database';
import { loadConfig } from '../src/config';
import { startQueueConsumer } from '../src/jobs/consumer';
import { createLogger } from '../src/lib/logger';

const config = loadConfig(process.env);
const queueReady = config.redisUrl !== null && config.databaseUrl !== null;

test.skipIf(!queueReady)(
  'memproses job dari queue dan menyimpan hasil ke database',
  async () => {
    if (config.redisUrl === null || config.databaseUrl === null) {
      return;
    }

    const server = Bun.serve({
      port: 0,
      fetch(request) {
        if (new URL(request.url).pathname === '/') {
          return new Response('<h1>Queue OK</h1>', {
            headers: { 'content-type': 'text/html; charset=utf-8' },
          });
        }
        return new Response('not found', { status: 404 });
      },
    });

    const runId = `queue-test-${Date.now()}`;
    const connection = new Redis(config.redisUrl, { maxRetriesPerRequest: null });
    const queue = new Queue(config.queueName, { connection });
    const consumer = await startQueueConsumer(config, createLogger('error', () => undefined));
    const prisma = createPrismaClient(config.databaseUrl);

    try {
      await queue.add(
        'run',
        {
          schemaVersion: 1,
          runId,
          projectId: 'project-queue-test',
          testCaseIds: ['tc-queue'],
          environment: { name: 'Local' },
          baseUrl: `http://127.0.0.1:${server.port}`,
          timeoutMs: 10_000,
          tests: [
            {
              testCaseId: 'tc-queue',
              name: 'Queue smoke test',
              steps: [
                { action: 'navigate', url: '/' },
                { action: 'assertText', selector: 'h1', expected: 'Queue OK' },
              ],
            },
          ],
        },
        { jobId: runId },
      );

      let run = await prisma.testRun.findUnique({
        where: { id: runId },
        include: { results: true },
      });
      for (let attempt = 0; attempt < 100; attempt += 1) {
        if (run?.status === 'passed' || run?.status === 'failed') {
          break;
        }
        await Bun.sleep(100);
        run = await prisma.testRun.findUnique({
          where: { id: runId },
          include: { results: true },
        });
      }

      if (run?.status !== 'passed' || run.results[0]?.status !== 'passed') {
        throw new Error(`Hasil run tidak sesuai: ${JSON.stringify(run?.status)}`);
      }
    } finally {
      await prisma.testRun.deleteMany({ where: { id: runId } });
      await prisma.$disconnect();
      await queue.close();
      await connection.quit();
      await consumer.close();
      server.stop(true);
    }
  },
  30_000,
);
