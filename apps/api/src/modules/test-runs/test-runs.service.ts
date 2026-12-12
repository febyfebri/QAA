import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateTestRunDto } from './dto/create-test-run.dto';
import { TestRunResponseDto } from './dto/test-run-response.dto';
import { UpdateTestRunDto } from './dto/update-test-run.dto';
import {
  BASE_URL_VARIABLE,
  DEFAULT_PROJECT_ID,
  DEFAULT_TIMEOUT_MS,
} from './test-run.constants';

export interface TestRunListQuery {
  q?: string;
  status?: string;
  suiteId?: string;
  environmentId?: string;
  trigger?: string;
}

interface JobStep {
  action: 'navigate' | 'click' | 'type' | 'assertText' | 'assertVisible';
  url?: string;
  selector?: string;
  value?: string;
  expected?: string;
}

interface JobTest {
  testCaseId: string;
  name: string;
  steps: JobStep[];
}

interface ApiTestStep {
  testCaseId: string;
  name: string;
  method: string;
  url: string;
}

interface JobPayload {
  schemaVersion: 1;
  runId: string;
  projectId: string;
  testCaseIds: string[];
  environment: { name: string };
  baseUrl: string;
  timeoutMs: number;
  tests: JobTest[];
  apiTests: ApiTestStep[];
}

const runInclude = {
  suite: { select: { name: true } },
  environment: { select: { name: true } },
  results: { orderBy: { createdAt: 'asc' } },
} satisfies Prisma.TestRunInclude;

type TestRunWithRelations = Prisma.TestRunGetPayload<{ include: typeof runInclude }>;

function parsePayload(raw: string): Partial<JobPayload> {
  try {
    const parsed: unknown = JSON.parse(raw);
    return typeof parsed === 'object' && parsed !== null ? (parsed as Partial<JobPayload>) : {};
  } catch {
    return {};
  }
}

function toIso(value: Date | null): string | null {
  return value ? value.toISOString() : null;
}

function toResponse(run: TestRunWithRelations): TestRunResponseDto {
  const payload = parsePayload(run.jobPayload);
  const passed = run.results.filter((result) => result.status === 'passed').length;
  const failed = run.results.filter((result) => result.status === 'failed').length;
  const skipped = run.results.length - passed - failed;
  const durationMs =
    run.startedAt && run.finishedAt
      ? run.finishedAt.getTime() - run.startedAt.getTime()
      : null;

  return {
    id: run.id,
    projectId: run.projectId,
    name: run.name,
    suiteId: run.suiteId,
    suiteName: run.suite?.name ?? null,
    environmentId: run.environmentId,
    environmentName: run.environment?.name ?? null,
    trigger: run.trigger,
    triggeredBy: run.triggeredBy,
    browsers: run.browsers,
    type: run.type,
    status: run.status,
    error: run.error,
    queuedAt: run.queuedAt.toISOString(),
    startedAt: toIso(run.startedAt),
    finishedAt: toIso(run.finishedAt),
    durationMs,
    passed,
    failed,
    skipped,
    testCaseIds: payload.testCaseIds ?? [],
    results: run.results.map((result) => ({
      id: result.id,
      testCaseId: result.testCaseId,
      name: result.name,
      status: result.status,
      durationMs: result.durationMs,
      error: result.error,
      artifacts: result.artifacts,
      createdAt: result.createdAt.toISOString(),
    })),
  };
}

function normalizeAction(action: string): string {
  return action.trim().toLowerCase();
}

function toUiStep(step: { action: string; target: string; value: string; expected: string }, baseUrl: string): JobStep | null {
  const action = normalizeAction(step.action);
  const target = step.target.trim();

  switch (action) {
    case 'navigate': {
      const url = target.startsWith('http://') || target.startsWith('https://')
        ? target
        : `${baseUrl.replace(/\/+$/, '')}/${target.replace(/^\/+/, '')}`;
      return { action: 'navigate', url };
    }
    case 'click':
      return target ? { action: 'click', selector: target } : null;
    case 'type':
      return target ? { action: 'type', selector: target, value: step.value } : null;
    case 'assert text':
      return target ? { action: 'assertText', selector: target, expected: step.expected || step.value } : null;
    case 'assert visible':
      return target ? { action: 'assertVisible', selector: target } : null;
    default:
      return null;
  }
}

@Injectable()
export class TestRunsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: TestRunListQuery = {}): Promise<TestRunResponseDto[]> {
    const search = query.q?.trim();
    const where: Prisma.TestRunWhereInput = {
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              { triggeredBy: { contains: search, mode: 'insensitive' } },
              { id: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
      ...(query.status?.trim() ? { status: query.status.trim() } : {}),
      ...(query.suiteId?.trim() ? { suiteId: query.suiteId.trim() } : {}),
      ...(query.environmentId?.trim() ? { environmentId: query.environmentId.trim() } : {}),
      ...(query.trigger?.trim() ? { trigger: query.trigger.trim() } : {}),
    };

    const runs = await this.prisma.testRun.findMany({
      where,
      include: runInclude,
      orderBy: { queuedAt: 'desc' },
    });
    return runs.map(toResponse);
  }

  async findOne(id: string): Promise<TestRunResponseDto> {
    const run = await this.prisma.testRun.findUnique({ where: { id }, include: runInclude });
    if (!run) {
      throw new NotFoundException(`Test run ${id} not found`);
    }
    return toResponse(run);
  }

  async create(dto: CreateTestRunDto): Promise<TestRunResponseDto> {
    const environment = await this.prisma.environment.findUnique({
      where: { id: dto.environmentId },
      include: { variables: true },
    });
    if (!environment) {
      throw new BadRequestException(`Environment ${dto.environmentId} not found`);
    }

    const baseUrlVariable = environment.variables.find(
      (variable) => variable.key.toLowerCase() === BASE_URL_VARIABLE.toLowerCase(),
    );
    if (!baseUrlVariable || baseUrlVariable.value.trim().length === 0) {
      throw new BadRequestException(
        `Environment ${environment.name} belum memiliki variabel ${BASE_URL_VARIABLE}`,
      );
    }

    if (dto.suiteId) {
      const suite = await this.prisma.testSuite.findUnique({ where: { id: dto.suiteId } });
      if (!suite) {
        throw new BadRequestException(`Test suite ${dto.suiteId} not found`);
      }
    }

    const uniqueIds = [...new Set(dto.testCaseIds)];
    const testCases = await this.prisma.testCase.findMany({ where: { id: { in: uniqueIds } } });
    if (testCases.length !== uniqueIds.length) {
      const found = new Set(testCases.map((testCase) => testCase.id));
      const missing = uniqueIds.filter((id) => !found.has(id));
      throw new BadRequestException(`Test case tidak ditemukan: ${missing.join(', ')}`);
    }

    const baseUrl = baseUrlVariable.value.trim();
    const runId = `run_${randomUUID()}`;
    const timeoutMs = dto.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    const orderedCases = uniqueIds.map((id) => testCases.find((testCase) => testCase.id === id)!);

    const tests: JobTest[] = [];
    const apiTests: ApiTestStep[] = [];
    for (const testCase of orderedCases) {
      if (testCase.type === 'API') {
        const apiSteps = testCase.apiSteps as unknown;
        if (Array.isArray(apiSteps)) {
          for (const step of apiSteps) {
            if (typeof step !== 'object' || step === null) continue;
            const record = step as Record<string, unknown>;
            apiTests.push({
              testCaseId: testCase.id,
              name: typeof record.name === 'string' ? record.name : testCase.name,
              method: typeof record.method === 'string' ? record.method : 'GET',
              url: typeof record.url === 'string' ? record.url : '',
            });
          }
        }
        continue;
      }

      const rawSteps = Array.isArray(testCase.steps) ? testCase.steps : [];
      const steps = rawSteps
        .map((step) => {
          if (typeof step !== 'object' || step === null) return null;
          const record = step as Record<string, unknown>;
          if (record.enabled === false) return null;
          return toUiStep(
            {
              action: typeof record.action === 'string' ? record.action : '',
              target: typeof record.target === 'string' ? record.target : '',
              value: typeof record.value === 'string' ? record.value : '',
              expected: typeof record.expected === 'string' ? record.expected : '',
            },
            baseUrl,
          );
        })
        .filter((step): step is JobStep => step !== null);

      if (steps.length > 0) {
        tests.push({ testCaseId: testCase.id, name: testCase.name, steps });
      }
    }

    const hasApi = orderedCases.some((testCase) => testCase.type === 'API');
    const hasUi = orderedCases.some((testCase) => testCase.type !== 'API');
    const type = hasApi && hasUi ? 'Mixed' : hasApi ? 'API' : 'UI';
    const name =
      dto.name?.trim() ||
      `${environment.name} · ${orderedCases.length} cases · ${dto.trigger ?? 'Manual'}`;

    const payload: JobPayload = {
      schemaVersion: 1,
      runId,
      projectId: dto.projectId?.trim() || DEFAULT_PROJECT_ID,
      testCaseIds: uniqueIds,
      environment: { name: environment.name },
      baseUrl,
      timeoutMs,
      tests,
      apiTests,
    };

    const run = await this.prisma.testRun.create({
      data: {
        id: runId,
        projectId: payload.projectId,
        name,
        suiteId: dto.suiteId ?? null,
        environmentId: environment.id,
        trigger: dto.trigger ?? 'Manual',
        triggeredBy: dto.triggeredBy?.trim() || 'Sarah Kim',
        browsers: dto.browsers ?? [],
        type,
        status: 'queued',
        jobPayload: JSON.stringify(payload),
      },
      include: runInclude,
    });
    return toResponse(run);
  }

  async update(id: string, dto: UpdateTestRunDto): Promise<TestRunResponseDto> {
    const existing = await this.prisma.testRun.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Test run ${id} not found`);
    }

    const status = dto.status;
    const now = new Date();
    const run = await this.prisma.testRun.update({
      where: { id },
      data: {
        ...(dto.name !== undefined ? { name: dto.name } : {}),
        ...(status !== undefined
          ? {
              status,
              ...(status === 'running' ? { startedAt: existing.startedAt ?? now, finishedAt: null } : {}),
              ...(status === 'queued' ? { startedAt: null, finishedAt: null } : {}),
              ...(status === 'passed' || status === 'failed' || status === 'cancelled'
                ? { finishedAt: now }
                : {}),
            }
          : {}),
      },
      include: runInclude,
    });
    return toResponse(run);
  }

  async cancel(id: string): Promise<TestRunResponseDto> {
    const existing = await this.prisma.testRun.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Test run ${id} not found`);
    }
    if (!['queued', 'running'].includes(existing.status)) {
      throw new ConflictException(
        `Test run ${id} sudah selesai (${existing.status}) dan tidak dapat dibatalkan`,
      );
    }

    const run = await this.prisma.testRun.update({
      where: { id },
      data: { status: 'cancelled', finishedAt: new Date() },
      include: runInclude,
    });
    return toResponse(run);
  }

  async remove(id: string): Promise<void> {
    const existing = await this.prisma.testRun.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Test run ${id} not found`);
    }
    if (existing.status === 'running') {
      throw new ConflictException(`Test run ${id} sedang berjalan; batalkan terlebih dahulu`);
    }
    await this.prisma.testRun.delete({ where: { id } });
  }
}
