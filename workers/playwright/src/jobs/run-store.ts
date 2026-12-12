import type { PrismaClient } from '@qa/database';
import type { JobResult } from '@qa/shared';

export interface RunLike {
  runId: string;
  projectId: string;
  testCaseIds?: string[];
}

function expectedResultCount(jobPayload: string): number {
  try {
    const parsed: unknown = JSON.parse(jobPayload);
    if (typeof parsed === 'object' && parsed !== null && 'testCaseIds' in parsed) {
      const ids = (parsed as { testCaseIds?: unknown }).testCaseIds;
      if (Array.isArray(ids) && ids.length > 0) {
        return ids.length;
      }
    }
  } catch {
    // payload lama atau rusak: anggap run selesai saat hasil pertama tersimpan
  }
  return 0;
}

export async function markRunRunning(
  prisma: PrismaClient | null,
  job: RunLike,
): Promise<void> {
  if (prisma === null) {
    return;
  }

  const existing = await prisma.testRun.findUnique({
    where: { id: job.runId },
    select: { startedAt: true },
  });

  if (existing === null) {
    await prisma.testRun.create({
      data: {
        id: job.runId,
        projectId: job.projectId,
        status: 'running',
        jobPayload: JSON.stringify({ testCaseIds: job.testCaseIds ?? [] }),
        startedAt: new Date(),
      },
    });
    return;
  }

  await prisma.testRun.update({
    where: { id: job.runId },
    data: {
      status: 'running',
      startedAt: existing.startedAt ?? new Date(),
      finishedAt: null,
      error: null,
    },
  });
}

export async function saveRunResult(
  prisma: PrismaClient | null,
  runId: string,
  result: JobResult,
): Promise<void> {
  if (prisma === null) {
    return;
  }

  await prisma.$transaction(async (tx) => {
    for (const test of result.tests) {
      await tx.testRunResult.upsert({
        where: { runId_testCaseId: { runId, testCaseId: test.testCaseId } },
        create: {
          runId,
          testCaseId: test.testCaseId,
          name: test.name,
          status: test.status,
          durationMs: test.durationMs,
          error: test.error,
          artifacts: test.artifacts,
        },
        update: {
          name: test.name,
          status: test.status,
          durationMs: test.durationMs,
          error: test.error,
          artifacts: test.artifacts,
        },
      });
    }

    const run = await tx.testRun.findUnique({
      where: { id: runId },
      include: { results: true },
    });
    if (run === null) {
      return;
    }

    const expected = expectedResultCount(run.jobPayload);
    const complete = expected === 0 || run.results.length >= expected;
    const failed = run.results.some((item) => item.status !== 'passed');

    await tx.testRun.update({
      where: { id: runId },
      data: {
        status: complete ? (failed ? 'failed' : 'passed') : 'running',
        finishedAt: complete ? new Date() : null,
        error: null,
      },
    });
  });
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
