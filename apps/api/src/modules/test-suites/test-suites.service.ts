import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, type TestSuite } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateTestSuiteDto } from './dto/create-test-suite.dto';
import { TestSuiteResponseDto } from './dto/test-suite-response.dto';
import { UpdateTestSuiteDto } from './dto/update-test-suite.dto';

export interface TestSuiteListQuery {
  q?: string;
  owner?: string;
  tag?: string;
  status?: string;
}

function toResponse(suite: TestSuite): TestSuiteResponseDto {
  return {
    id: suite.id,
    name: suite.name,
    description: suite.description,
    parentSuiteId: suite.parentSuiteId,
    owner: suite.owner,
    tags: suite.tags,
    defaultEnvironment: suite.defaultEnvironment,
    browsers: suite.browsers,
    runMode: suite.runMode,
    maxWorkers: suite.maxWorkers,
    retryCount: suite.retryCount,
    timeoutSeconds: suite.timeoutSeconds,
    stopOnFailure: suite.stopOnFailure,
    runOnSchedule: suite.runOnSchedule,
    cronPreset: suite.cronPreset,
    timezone: suite.timezone,
    cronExpression: suite.cronExpression,
    notifyOnFailure: suite.notifyOnFailure,
    slackChannel: suite.slackChannel,
    emailRecipients: suite.emailRecipients,
    status: suite.status,
    createdAt: suite.createdAt,
    updatedAt: suite.updatedAt,
  };
}

@Injectable()
export class TestSuitesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: TestSuiteListQuery = {}): Promise<TestSuiteResponseDto[]> {
    const search = query.q?.trim();
    const where: Prisma.TestSuiteWhereInput = {
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              { description: { contains: search, mode: 'insensitive' } },
              { owner: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
      ...(query.owner?.trim() ? { owner: query.owner.trim() } : {}),
      ...(query.tag?.trim() ? { tags: { has: query.tag.trim() } } : {}),
      ...(query.status?.trim() ? { status: query.status.trim() } : {}),
    };

    const suites = await this.prisma.testSuite.findMany({
      where,
      orderBy: { updatedAt: 'desc' },
    });
    return suites.map(toResponse);
  }

  async findOne(id: string): Promise<TestSuiteResponseDto> {
    const suite = await this.prisma.testSuite.findUnique({ where: { id } });
    if (!suite) {
      throw new NotFoundException(`Test suite ${id} not found`);
    }
    return toResponse(suite);
  }

  async create(dto: CreateTestSuiteDto): Promise<TestSuiteResponseDto> {
    await this.assertParentSuite(dto.parentSuiteId);
    const suite = await this.prisma.testSuite.create({ data: { ...dto } });
    return toResponse(suite);
  }

  async update(id: string, dto: UpdateTestSuiteDto): Promise<TestSuiteResponseDto> {
    await this.ensureExists(id);
    if (dto.parentSuiteId === id) {
      throw new BadRequestException('Test suite tidak boleh menjadi parent dirinya sendiri');
    }
    await this.assertParentSuite(dto.parentSuiteId);

    const suite = await this.prisma.testSuite.update({
      where: { id },
      data: { ...dto },
    });
    return toResponse(suite);
  }

  async remove(id: string): Promise<void> {
    await this.ensureExists(id);
    await this.prisma.testSuite.delete({ where: { id } });
  }

  private async ensureExists(id: string): Promise<void> {
    const suite = await this.prisma.testSuite.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!suite) {
      throw new NotFoundException(`Test suite ${id} not found`);
    }
  }

  private async assertParentSuite(parentSuiteId: string | null | undefined): Promise<void> {
    if (!parentSuiteId) {
      return;
    }
    const parent = await this.prisma.testSuite.findUnique({
      where: { id: parentSuiteId },
      select: { id: true },
    });
    if (!parent) {
      throw new BadRequestException(`Parent suite ${parentSuiteId} not found`);
    }
  }
}
