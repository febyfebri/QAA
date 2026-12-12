import type { PrismaClient } from '@qa/database';
import type { JobResult, PlaywrightJob } from '@qa/shared';

export async function markRunRunning(
  prisma: PrismaClient | null,
  job: PlaywrightJob,
): Promise<void> {
  if (prisma === null) {
    return;
  }

  await prisma.testRun.upsert({
    where: { id: job.runId },
    create: {
      id: job.runId,
      projectId: job.projectId,
      status: 'running',
      jobPayload: JSON.stringify(job),
      startedAt: new Date(),
    },
    update: {
      status: 'running',
      startedAt: new Date(),
      finishedAt: null,
      error: null,
    },
  });
}

export async function saveRunResult(
  prisma: PrismaClient | null,
  job: PlaywrightJob,
  result: JobResult,
): Promise<void> {
  if (prisma === null) {
    return;
  }

  await prisma.$transaction([
    prisma.testRunResult.deleteMany({ where: { runId: job.runId } }),
    prisma.testRun.update({
      where: { id: job.runId },
      data: {
        status: result.status,
        finishedAt: new Date(result.finishedAt),
        error: null,
        results: {
          create: result.tests.map((test) => ({
            testCaseId: test.testCaseId,
            name: test.name,
            status: test.status,
            durationMs: test.durationMs,
            error: test.error,
            artifacts: test.artifacts,
          })),
        },
      },
    }),
  ]);
}

export async function markRunFailed(
  prisma: PrismaClient | null,
  runId: string,
  error: string,
): Promise<void> {
  if (prisma === null) {
    return;
  }

  await prisma.testRun.updateMany({
    where: { id: runId },
    data: {
      status: 'failed',
      finishedAt: new Date(),
      error,
    },
  });
}
