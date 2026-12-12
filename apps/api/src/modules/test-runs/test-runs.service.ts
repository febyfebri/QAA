import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type {
  ApiRunJob,
  ApiStepDefinition,
  ApiTestCaseDefinition,
  CodeRunJob,
  PlaywrightJob,
  TestStep,
} from '@qa/shared';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateTestRunDto } from './dto/create-test-run.dto';
import { TestRunResponseDto } from './dto/test-run-response.dto';
import { UpdateTestRunDto } from './dto/update-test-run.dto';
import { TestRunQueueService, type QueueJob } from './test-run-queue.service';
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

interface JobTest {
  testCaseId: string;
  name: string;
  steps: TestStep[];
}

interface RunPayloadMetadata {
  kind: 'run';
  testCaseIds: string[];
  uiTestCaseIds: string[];
  apiTestCaseIds: string[];
}

const API_METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as const;
type ApiMethodName = (typeof API_METHODS)[number];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function toKeyValues(value: unknown): { key: string; value: string; enabled: boolean }[] {
  if (!Array.isArray(value)) return [];
  return value.filter(isRecord).map((item) => ({
    key: asString(item.key),
    value: asString(item.value),
    enabled: item.enabled !== false,
  }));
}

interface ParsedCode {
  entry: string;
  files: { path: string; content: string }[];
}

function parseCode(value: unknown): ParsedCode {
  if (!isRecord(value)) {
    return { entry: '', files: [] };
  }
  const files = Array.isArray(value.files)
    ? value.files
        .filter(isRecord)
        .map((file) => ({
          path: asString(file.path),
          content: asString(file.content),
        }))
        .filter((file) => file.path.length > 0)
    : [];
  return { entry: asString(value.entry), files };
}

function toApiStep(input: unknown): ApiStepDefinition | null {
  if (!isRecord(input)) return null;
  const url = asString(input.url).trim();
  if (!url) return null;
  const method = API_METHODS.includes(input.method as ApiMethodName)
    ? (input.method as ApiMethodName)
    : 'GET';

  return {
    name: asString(input.name).trim() || url,
    method,
    url,
    params: toKeyValues(input.params),
    headers: toKeyValues(input.headers),
    bodyType: input.bodyType === 'json' || input.bodyType === 'multipart' ? input.bodyType : 'none',
    body: asString(input.body),
    formFields: Array.isArray(input.formFields)
      ? input.formFields.filter(isRecord).map((field, index) => ({
          id: asString(field.id) || String(index + 1),
          key: asString(field.key),
          kind: field.kind === 'file' ? 'file' : 'text',
          value: asString(field.value),
          ...(field.kind === 'file' && typeof field.fileName === 'string'
            ? { fileName: field.fileName }
            : {}),
        }))
      : [],
    expectations: Array.isArray(input.expectations)
      ? input.expectations.filter(isRecord).map((expectation, index) => ({
          id: asString(expectation.id) || String(index + 1),
          text: asString(expectation.text),
          actual: asString(expectation.actual),
        }))
      : [],
    extractions: Array.isArray(input.extractions)
      ? input.extractions.filter(isRecord).map((extraction, index) => ({
          id: asString(extraction.id) || String(index + 1),
          path: asString(extraction.path),
          variable: asString(extraction.variable),
        }))
      : [],
  };
}

const runInclude = {
  suite: { select: { name: true } },
  environment: { select: { name: true } },
  results: { orderBy: { createdAt: 'asc' } },
} satisfies Prisma.TestRunInclude;

type TestRunWithRelations = Prisma.TestRunGetPayload<{ include: typeof runInclude }>;

function parsePayload(raw: string): Partial<RunPayloadMetadata> {
  try {
    const parsed: unknown = JSON.parse(raw);
    return isRecord(parsed) ? (parsed as Partial<RunPayloadMetadata>) : {};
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

function toUiStep(step: { action: string; target: string; value: string; expected: string }, baseUrl: string): TestStep | null {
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
    case 'select':
      return target ? { action: 'select', selector: target, value: step.value } : null;
    case 'hover':
      return target ? { action: 'hover', selector: target } : null;
    case 'wait':
    case 'wait for':
      return target ? { action: 'waitFor', selector: target, state: 'visible' } : null;
    case 'assert text':
      return target ? { action: 'assertText', selector: target, expected: step.expected || step.value } : null;
    case 'assert visible':
      return target ? { action: 'assertVisible', selector: target } : null;
    case 'assert url': {
      const expected = step.expected || step.value || target;
      return expected ? { action: 'assertUrl', expected } : null;
    }
    case 'assert count': {
      const expected = Number(step.value || step.expected);
      return target && Number.isInteger(expected) && expected >= 0
        ? { action: 'assertCount', selector: target, expected }
        : null;
    }
    default:
      return null;
  }
}

@Injectable()
export class TestRunsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly queue: TestRunQueueService,
  ) {}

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
    const apiTests: ApiTestCaseDefinition[] = [];
    const codeTests: { testCaseId: string; code: ParsedCode }[] = [];
    for (const testCase of orderedCases) {
      const code = parseCode(testCase.code);
      if (code.entry.length > 0 && code.files.length > 0) {
        codeTests.push({ testCaseId: testCase.id, code });
        continue;
      }
      if (testCase.type === 'API') {
        const rawApiSteps = Array.isArray(testCase.apiSteps) ? testCase.apiSteps : [];
        const steps = rawApiSteps
          .map(toApiStep)
          .filter((step): step is ApiStepDefinition => step !== null);
        if (steps.length > 0) {
          apiTests.push({ testCaseId: testCase.id, name: testCase.name, steps });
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
        .filter((step): step is TestStep => step !== null);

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

    const projectId = dto.projectId?.trim() || DEFAULT_PROJECT_ID;
    const payload: RunPayloadMetadata = {
      kind: 'run',
      testCaseIds: uniqueIds,
      uiTestCaseIds: tests.map((test) => test.testCaseId),
      apiTestCaseIds: apiTests.map((test) => test.testCaseId),
    };

    const run = await this.prisma.testRun.create({
      data: {
        id: runId,
        projectId,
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

    const jobs: QueueJob[] = [];
    if (tests.length > 0) {
      const uiJob: PlaywrightJob = {
        schemaVersion: 1,
        runId,
        projectId,
        testCaseIds: tests.map((test) => test.testCaseId),
        environment: { name: environment.name },
        baseUrl,
        timeoutMs,
        tests,
      };
      jobs.push({ name: 'run', data: uiJob });
    }
    for (const { testCaseId, code } of codeTests) {
      const entry = code.files.some((file) => file.path === code.entry)
        ? code.entry
        : code.files[0]!.path;
      const codeJob: CodeRunJob = {
        schemaVersion: 1,
        kind: 'code',
        runId,
        projectId,
        testCaseIds: [testCaseId],
        environment: { id: environment.id, name: environment.name },
        baseUrl,
        timeoutMs,
        variables: environment.variables
          .filter((variable) => variable.type !== 'secret')
          .map((variable) => ({ key: variable.key, value: variable.value })),
        entry,
        files: code.files,
      };
      jobs.push({ name: `code-${testCaseId}`, data: codeJob });
    }

    if (apiTests.length > 0) {
      const apiJob: ApiRunJob = {
        schemaVersion: 1,
        kind: 'api',
        runId,
        projectId,
        testCaseIds: apiTests.map((test) => test.testCaseId),
        environment: { id: environment.id, name: environment.name },
        baseUrl,
        timeoutMs,
        variables: environment.variables
          .filter((variable) => variable.type !== 'secret')
          .map((variable) => ({ key: variable.key, value: variable.value })),
        apiTests,
      };
      jobs.push({ name: 'api-run', data: apiJob });
    }

    if (jobs.length === 0) {
      const updated = await this.prisma.testRun.update({
        where: { id: runId },
        data: {
          status: 'failed',
          error: 'Tidak ada step yang dapat dieksekusi worker',
          finishedAt: new Date(),
        },
        include: runInclude,
      });
      return toResponse(updated);
    }

    try {
      await this.queue.enqueue(runId, jobs);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      const updated = await this.prisma.testRun.update({
        where: { id: runId },
        data: {
          status: 'failed',
          error: `Gagal mengirim job ke queue: ${message}`,
          finishedAt: new Date(),
        },
        include: runInclude,
      });
      return toResponse(updated);
    }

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
