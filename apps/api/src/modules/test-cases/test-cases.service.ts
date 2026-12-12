import { randomUUID } from 'node:crypto';
import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, type TestCase } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import {
  DEFAULT_TEST_CASE_SETTINGS,
  type TestCaseSettings,
} from './test-case.constants';
import { CreateTestCaseDto } from './dto/create-test-case.dto';
import { TestCaseResponseDto } from './dto/test-case-response.dto';
import { UpdateTestCaseDto } from './dto/update-test-case.dto';

export interface TestCaseListQuery {
  q?: string;
  type?: string;
  suiteId?: string;
  status?: string;
  priority?: string;
  tag?: string;
  owner?: string;
}

function asArray<T>(value: Prisma.JsonValue): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

interface TestCaseCode {
  entry: string;
  files: { path: string; content: string }[];
}

function asCode(value: Prisma.JsonValue): TestCaseCode {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return { entry: '', files: [] };
  }
  const record = value as Record<string, unknown>;
  const entry = typeof record.entry === 'string' ? record.entry : '';
  const files = Array.isArray(record.files)
    ? record.files
        .filter((file): file is Record<string, unknown> => typeof file === 'object' && file !== null)
        .map((file) => ({
          path: typeof file.path === 'string' ? file.path : '',
          content: typeof file.content === 'string' ? file.content : '',
        }))
        .filter((file) => file.path.length > 0)
    : [];
  return { entry, files };
}

function asSettings(value: Prisma.JsonValue): TestCaseSettings {
  if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
    return { ...DEFAULT_TEST_CASE_SETTINGS, ...(value as Partial<TestCaseSettings>) };
  }
  return DEFAULT_TEST_CASE_SETTINGS;
}

function toJson(value: unknown): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
}

function generateKey(): string {
  return `TC-${randomUUID().replace(/-/g, '').slice(0, 8).toUpperCase()}`;
}

function toResponse(testCase: TestCase): TestCaseResponseDto {
  return {
    id: testCase.id,
    key: testCase.key,
    name: testCase.name,
    description: testCase.description,
    type: testCase.type,
    suiteId: testCase.suiteId,
    priority: testCase.priority,
    status: testCase.status,
    tags: testCase.tags,
    owner: testCase.owner,
    jiraKey: testCase.jiraKey,
    steps: asArray<Record<string, unknown>>(testCase.steps),
    apiSteps: asArray<Record<string, unknown>>(testCase.apiSteps),
    code: asCode(testCase.code),
    dataParameters: asArray<Record<string, string>>(testCase.dataParameters),
    preconditions: asArray<string>(testCase.preconditions),
    settings: asSettings(testCase.settings),
    lastResult: testCase.lastResult,
    lastRunAt: testCase.lastRunAt,
    durationMs: testCase.durationMs,
    createdAt: testCase.createdAt,
    updatedAt: testCase.updatedAt,
  };
}

@Injectable()
export class TestCasesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: TestCaseListQuery = {}): Promise<TestCaseResponseDto[]> {
    const search = query.q?.trim();
    const where: Prisma.TestCaseWhereInput = {
      ...(search
        ? {
            OR: [
              { key: { contains: search, mode: 'insensitive' } },
              { name: { contains: search, mode: 'insensitive' } },
              { description: { contains: search, mode: 'insensitive' } },
              { owner: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
      ...(query.type?.trim() ? { type: query.type.trim() } : {}),
      ...(query.suiteId?.trim() ? { suiteId: query.suiteId.trim() } : {}),
      ...(query.status?.trim() ? { status: query.status.trim() } : {}),
      ...(query.priority?.trim() ? { priority: query.priority.trim() } : {}),
      ...(query.tag?.trim() ? { tags: { has: query.tag.trim() } } : {}),
      ...(query.owner?.trim() ? { owner: query.owner.trim() } : {}),
    };

    const testCases = await this.prisma.testCase.findMany({
      where,
      orderBy: { updatedAt: 'desc' },
    });
    return testCases.map(toResponse);
  }

  async findOne(id: string): Promise<TestCaseResponseDto> {
    const testCase = await this.prisma.testCase.findUnique({ where: { id } });
    if (!testCase) {
      throw new NotFoundException(`Test case ${id} not found`);
    }
    return toResponse(testCase);
  }

  async create(dto: CreateTestCaseDto): Promise<TestCaseResponseDto> {
    await this.assertSuite(dto.suiteId);
    const key = dto.key?.trim() || generateKey();
    await this.assertKeyUnique(key);

    const settings: TestCaseSettings = { ...DEFAULT_TEST_CASE_SETTINGS, ...dto.settings };
    const data: Prisma.TestCaseUncheckedCreateInput = {
      key,
      name: dto.name,
      description: dto.description ?? '',
      type: dto.type ?? 'UI',
      suiteId: dto.suiteId ?? null,
      priority: dto.priority ?? 'Medium',
      status: dto.status ?? 'Draft',
      tags: dto.tags ?? [],
      owner: dto.owner ?? '',
      jiraKey: dto.jiraKey ?? '',
      steps: toJson(dto.steps ?? []),
      apiSteps: toJson(dto.apiSteps ?? []),
      code: toJson(dto.code ?? { entry: '', files: [] }),
      dataParameters: toJson(dto.dataParameters ?? []),
      preconditions: toJson(dto.preconditions ?? []),
      settings: toJson(settings),
    };

    const testCase = await this.prisma.testCase.create({ data });
    return toResponse(testCase);
  }

  async update(id: string, dto: UpdateTestCaseDto): Promise<TestCaseResponseDto> {
    const existing = await this.prisma.testCase.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Test case ${id} not found`);
    }
    await this.assertSuite(dto.suiteId);
    if (dto.key !== undefined && dto.key !== existing.key) {
      await this.assertKeyUnique(dto.key, id);
    }

    const data: Prisma.TestCaseUncheckedUpdateInput = {};
    if (dto.key !== undefined) data.key = dto.key;
    if (dto.name !== undefined) data.name = dto.name;
    if (dto.description !== undefined) data.description = dto.description;
    if (dto.type !== undefined) data.type = dto.type;
    if (dto.suiteId !== undefined) data.suiteId = dto.suiteId;
    if (dto.priority !== undefined) data.priority = dto.priority;
    if (dto.status !== undefined) data.status = dto.status;
    if (dto.tags !== undefined) data.tags = dto.tags;
    if (dto.owner !== undefined) data.owner = dto.owner;
    if (dto.jiraKey !== undefined) data.jiraKey = dto.jiraKey;
    if (dto.steps !== undefined) data.steps = toJson(dto.steps);
    if (dto.apiSteps !== undefined) data.apiSteps = toJson(dto.apiSteps);
    if (dto.code !== undefined) data.code = toJson(dto.code);
    if (dto.dataParameters !== undefined) data.dataParameters = toJson(dto.dataParameters);
    if (dto.preconditions !== undefined) data.preconditions = toJson(dto.preconditions);
    if (dto.settings !== undefined) {
      data.settings = toJson({ ...asSettings(existing.settings), ...dto.settings });
    }

    const testCase = await this.prisma.testCase.update({ where: { id }, data });
    return toResponse(testCase);
  }

  async remove(id: string): Promise<void> {
    const testCase = await this.prisma.testCase.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!testCase) {
      throw new NotFoundException(`Test case ${id} not found`);
    }
    await this.prisma.testCase.delete({ where: { id } });
  }

  private async assertSuite(suiteId: string | null | undefined): Promise<void> {
    if (!suiteId) {
      return;
    }
    const suite = await this.prisma.testSuite.findUnique({
      where: { id: suiteId },
      select: { id: true },
    });
    if (!suite) {
      throw new BadRequestException(`Test suite ${suiteId} not found`);
    }
  }

  private async assertKeyUnique(key: string, exceptId?: string): Promise<void> {
    const existing = await this.prisma.testCase.findUnique({
      where: { key },
      select: { id: true },
    });
    if (existing && existing.id !== exceptId) {
      throw new ConflictException(`Test case key ${key} already exists`);
    }
  }
}
