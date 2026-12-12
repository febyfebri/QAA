import { readFile } from 'node:fs/promises';
import { loadConfig } from './config';
import { createLogger } from './lib/logger';
import { runJob } from './runner/run-job';

async function main(): Promise<number> {
  const jobFile = process.argv[2];
  if (jobFile === undefined) {
    process.stderr.write('Usage: bun run src/index.ts <job.json>\n');
    return 2;
  }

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

process.exitCode = await main();
