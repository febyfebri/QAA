import { readFile } from 'node:fs/promises';
import { loadConfig } from './config';
import { startQueueConsumer } from './jobs/consumer';
import { createLogger } from './lib/logger';
import { runJob } from './runner/run-job';

async function runQueueMode(): Promise<number> {
  const config = loadConfig();
  const logger = createLogger(config.logLevel);
  const consumer = await startQueueConsumer(config, logger);
  let closing = false;

  const shutdown = (signal: string): void => {
    if (closing) {
      return;
    }
    closing = true;
    logger.warn('worker.shutdown', { signal });
    void consumer.close().finally(() => {
      process.exitCode = 0;
    });
  };

  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
  return 0;
}

async function runOneShot(jobFile: string): Promise<number> {
  const config = loadConfig();
  const logger = createLogger(config.logLevel);
  const controller = new AbortController();
  const onSignal = (signal: string): void => {
    logger.warn('worker.shutdown', { signal });
    controller.abort();
  };

  process.once('SIGINT', onSignal);
  process.once('SIGTERM', onSignal);

  try {
    const raw: unknown = JSON.parse(await readFile(jobFile, 'utf8'));
    const result = await runJob(raw, {
      config,
      logger,
      signal: controller.signal,
    });
    process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
    return result.status === 'passed' ? 0 : 1;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    logger.error('worker.failed', { message });
    return 1;
  } finally {
    process.off('SIGINT', onSignal);
    process.off('SIGTERM', onSignal);
  }
}

async function main(): Promise<number> {
  const args = process.argv.slice(2);
  if (args.includes('--queue')) {
    return runQueueMode();
  }

  const jobFile = args.find((arg) => !arg.startsWith('--'));
  if (jobFile === undefined) {
    process.stderr.write('Usage: bun run src/index.ts <job.json> | --queue\n');
    return 2;
  }
  return runOneShot(jobFile);
}

process.exitCode = await main();
