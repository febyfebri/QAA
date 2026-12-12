import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { decryptSecret, encryptSecret } from '../../lib/secret-cipher';
import { PrismaService } from '../../prisma/prisma.service';
import { SECRET_MASK } from './environment.constants';
import { CreateEnvironmentDto } from './dto/create-environment.dto';
import { EnvironmentCredentialDto } from './dto/environment-credential.dto';
import { EnvironmentVariableDto } from './dto/environment-variable.dto';
import { UpdateEnvironmentDto } from './dto/update-environment.dto';

const includeRelations = {
  variables: true,
  credentials: true,
} satisfies Prisma.EnvironmentInclude;

type EnvironmentWithRelations = Prisma.EnvironmentGetPayload<{
  include: typeof includeRelations;
}>;

type TransactionClient = Prisma.TransactionClient;

export interface EnvironmentVariableResponse {
  id: string;
  key: string;
  value: string;
  type: string;
  scope: string;
}

export interface EnvironmentCredentialResponse {
  id: string;
  role: string;
  username: string;
  password: string;
  lastUsed: Date | null;
}

export interface EnvironmentResponse {
  id: string;
  name: string;
  url: string;
  description: string;
  tag: string;
  stepTimeout: number;
  navTimeout: number;
  retries: number;
  browsers: string[];
  devices: string[];
  headless: boolean;
  setupHook: string;
  teardownHook: string;
  lastStatus: string | null;
  lastStatusText: string | null;
  lastLatencyMs: number | null;
  lastCheckedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  variables: EnvironmentVariableResponse[];
  credentials: EnvironmentCredentialResponse[];
}

export interface EnvironmentConnectionResponse {
  status: 'Online' | 'Degraded' | 'Offline';
  statusText: string;
  latencyMs: number | null;
  checkedAt: Date;
}

export interface EnvironmentVariableValueResponse {
  id: string;
  key: string;
  value: string;
}

const CONNECTION_TIMEOUT_MS = 5000;
const DEGRADED_LATENCY_MS = 1000;
const BLOCKED_HOSTS = new Set([
  '169.254.169.254',
  'fd00:ec2::254',
  'metadata.google.internal',
]);

function toResponse(environment: EnvironmentWithRelations): EnvironmentResponse {
  return {
    id: environment.id,
    name: environment.name,
    url: environment.url,
    description: environment.description,
    tag: environment.tag,
    stepTimeout: environment.stepTimeout,
    navTimeout: environment.navTimeout,
    retries: environment.retries,
    browsers: environment.browsers,
    devices: environment.devices,
    headless: environment.headless,
    setupHook: environment.setupHook,
    teardownHook: environment.teardownHook,
    lastStatus: environment.lastStatus,
    lastStatusText: environment.lastStatusText,
    lastLatencyMs: environment.lastLatencyMs,
    lastCheckedAt: environment.lastCheckedAt,
    createdAt: environment.createdAt,
    updatedAt: environment.updatedAt,
    variables: environment.variables.map((variable) => ({
      id: variable.id,
      key: variable.key,
      value: variable.type === 'secret' ? SECRET_MASK : variable.value,
      type: variable.type,
      scope: variable.scope,
    })),
    credentials: environment.credentials.map((credential) => ({
      id: credential.id,
      role: credential.role,
      username: credential.username,
      password: SECRET_MASK,
      lastUsed: credential.lastUsed,
    })),
  };
}

@Injectable()
export class EnvironmentsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query?: string): Promise<EnvironmentResponse[]> {
    const search = query?.trim();
    const environments = await this.prisma.environment.findMany({
      where: search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              { url: { contains: search, mode: 'insensitive' } },
              { tag: { contains: search, mode: 'insensitive' } },
            ],
          }
        : undefined,
      include: includeRelations,
      orderBy: { name: 'asc' },
    });

    return environments.map(toResponse);
  }

  async findOne(id: string): Promise<EnvironmentResponse> {
    const environment = await this.prisma.environment.findUnique({
      where: { id },
      include: includeRelations,
    });

    if (!environment) {
      throw new NotFoundException(`Environment ${id} not found`);
    }

    return toResponse(environment);
  }

  async testConnection(id: string): Promise<EnvironmentConnectionResponse> {
    const environment = await this.prisma.environment.findUnique({
      where: { id },
      select: { id: true, url: true },
    });

    if (!environment) {
      throw new NotFoundException(`Environment ${id} not found`);
    }

    let target: URL;
    try {
      target = new URL(environment.url);
    } catch {
      throw new BadRequestException('Environment URL is invalid');
    }

    if (target.protocol !== 'http:' && target.protocol !== 'https:') {
      throw new BadRequestException('Environment URL must use http or https');
    }
    if (BLOCKED_HOSTS.has(target.hostname.toLowerCase())) {
      throw new BadRequestException('Environment URL is not allowed');
    }

    // URL berasal dari operator yang mengonfigurasi environment sendiri. Saat
    // multi-tenant/auth ditambahkan, perlu allowlist jaringan yang lebih ketat.
    const startedAt = performance.now();
    const checkedAt = new Date();
    let status: EnvironmentConnectionResponse['status'];
    let latencyMs: number | null = null;

    try {
      const response = await fetch(target, {
        method: 'GET',
        redirect: 'manual',
        signal: AbortSignal.timeout(CONNECTION_TIMEOUT_MS),
        headers: { 'user-agent': 'qa-automation-management/0.1' },
      });
      await response.body?.cancel();

      latencyMs = Math.round(performance.now() - startedAt);
      status =
        response.status >= 400 || latencyMs >= DEGRADED_LATENCY_MS
          ? 'Degraded'
          : 'Online';
    } catch {
      status = 'Offline';
    }

    const statusText =
      status === 'Offline' ? 'Offline' : `${status} (${latencyMs}ms)`;

    await this.prisma.environment.update({
      where: { id },
      data: { lastStatus: status, lastStatusText: statusText, lastLatencyMs: latencyMs, lastCheckedAt: checkedAt },
    });

    return { status, statusText, latencyMs, checkedAt };
  }

  async revealVariable(
    environmentId: string,
    variableId: string,
  ): Promise<EnvironmentVariableValueResponse> {
    const variable = await this.prisma.environmentVariable.findFirst({
      where: { id: variableId, environmentId },
    });

    if (!variable) {
      throw new NotFoundException(`Variable ${variableId} not found`);
    }

    let value = variable.value;
    if (variable.type === 'secret') {
      try {
        value = decryptSecret(variable.value);
      } catch {
        throw new InternalServerErrorException('Unable to decrypt secret');
      }
    }

    return { id: variable.id, key: variable.key, value };
  }

  async create(dto: CreateEnvironmentDto): Promise<EnvironmentResponse> {
    const variables = dto.variables ?? [];
    const credentials = dto.credentials ?? [];
    this.assertUniqueVariableKeys(variables);

    for (const variable of variables) {
      if (variable.value === SECRET_MASK) {
        throw new BadRequestException(`value is required for variable ${variable.key}`);
      }
    }
    for (const credential of credentials) {
      if (credential.password === SECRET_MASK) {
        throw new BadRequestException(`password is required for credential ${credential.username}`);
      }
    }

    const environment = await this.prisma.environment.create({
      data: {
        name: dto.name,
        url: dto.url,
        description: dto.description ?? '',
        tag: dto.tag ?? 'Custom',
        stepTimeout: dto.stepTimeout ?? 10000,
        navTimeout: dto.navTimeout ?? 30000,
        retries: dto.retries ?? 0,
        browsers: dto.browsers ?? ['Chromium'],
        devices: dto.devices ?? ['Desktop 1440'],
        headless: dto.headless ?? true,
        setupHook: dto.setupHook ?? '',
        teardownHook: dto.teardownHook ?? '',
        variables: {
          create: variables.map((variable) => ({
            key: variable.key,
            value:
              variable.type === 'secret'
                ? encryptSecret(variable.value)
                : variable.value,
            type: variable.type,
            scope: variable.scope ?? 'Global',
          })),
        },
        credentials: {
          create: credentials.map((credential) => ({
            role: credential.role,
            username: credential.username,
            password: encryptSecret(credential.password),
          })),
        },
      },
      include: includeRelations,
    });

    return toResponse(environment);
  }

  async update(id: string, dto: UpdateEnvironmentDto): Promise<EnvironmentResponse> {
    await this.ensureExists(id);

    const { variables, credentials, ...general } = dto;

    const environment = await this.prisma.$transaction(async (tx) => {
      await tx.environment.update({ where: { id }, data: general });

      if (variables) {
        await this.syncVariables(tx, id, variables);
      }
      if (credentials) {
        await this.syncCredentials(tx, id, credentials);
      }

      return tx.environment.findUniqueOrThrow({
        where: { id },
        include: includeRelations,
      });
    });

    return toResponse(environment);
  }

  async remove(id: string): Promise<void> {
    try {
      await this.prisma.environment.delete({ where: { id } });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        throw new NotFoundException(`Environment ${id} not found`);
      }
      throw error;
    }
  }

  private async ensureExists(id: string): Promise<void> {
    const exists = await this.prisma.environment.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!exists) {
      throw new NotFoundException(`Environment ${id} not found`);
    }
  }

  private assertUniqueVariableKeys(variables: EnvironmentVariableDto[]): void {
    const seen = new Set<string>();
    for (const variable of variables) {
      if (seen.has(variable.key)) {
        throw new BadRequestException(`Duplicate variable key: ${variable.key}`);
      }
      seen.add(variable.key);
    }
  }

  private async syncVariables(
    tx: TransactionClient,
    environmentId: string,
    variables: EnvironmentVariableDto[],
  ): Promise<void> {
    this.assertUniqueVariableKeys(variables);

    const existing = await tx.environmentVariable.findMany({
      where: { environmentId },
    });
    const existingByKey = new Map(existing.map((variable) => [variable.key, variable]));

    for (const variable of variables) {
      const current = existingByKey.get(variable.key);

      if (!current) {
        if (variable.value === SECRET_MASK) {
          throw new BadRequestException(`value is required for variable ${variable.key}`);
        }
        await tx.environmentVariable.create({
          data: {
            environmentId,
            key: variable.key,
            type: variable.type,
            scope: variable.scope ?? 'Global',
            value:
              variable.type === 'secret'
                ? encryptSecret(variable.value)
                : variable.value,
          },
        });
        continue;
      }

      const keepSecret =
        current.type === 'secret' &&
        (variable.value === SECRET_MASK || variable.value === '');
      const value =
        variable.type === 'secret'
          ? keepSecret
            ? current.value
            : encryptSecret(variable.value)
          : variable.value;

      await tx.environmentVariable.update({
        where: { id: current.id },
        data: {
          type: variable.type,
          scope: variable.scope ?? current.scope,
          value,
        },
      });
    }

    await tx.environmentVariable.deleteMany({
      where: {
        environmentId,
        key: { notIn: variables.map((variable) => variable.key) },
      },
    });
  }

  private async syncCredentials(
    tx: TransactionClient,
    environmentId: string,
    credentials: EnvironmentCredentialDto[],
  ): Promise<void> {
    const existing = await tx.environmentCredential.findMany({
      where: { environmentId },
    });
    const existingById = new Map(existing.map((credential) => [credential.id, credential]));
    const keptIds: string[] = [];

    for (const credential of credentials) {
      if (credential.id) {
        const current = existingById.get(credential.id);
        if (!current) {
          throw new BadRequestException(`Unknown credential id: ${credential.id}`);
        }

        const keepPassword =
          credential.password === SECRET_MASK || credential.password === '';
        await tx.environmentCredential.update({
          where: { id: current.id },
          data: {
            role: credential.role,
            username: credential.username,
            password: keepPassword
              ? current.password
              : encryptSecret(credential.password),
          },
        });
        keptIds.push(current.id);
        continue;
      }

      if (credential.password === SECRET_MASK) {
        throw new BadRequestException(
          `password is required for new credential ${credential.username}`,
        );
      }

      const created = await tx.environmentCredential.create({
        data: {
          environmentId,
          role: credential.role,
          username: credential.username,
          password: encryptSecret(credential.password),
        },
      });
      keptIds.push(created.id);
    }

    await tx.environmentCredential.deleteMany({
      where: { environmentId, id: { notIn: keptIds } },
    });
  }
}
