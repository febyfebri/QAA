import {
  BadRequestException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GetObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { basename, extname } from 'node:path';
import type { Readable } from 'node:stream';
import { PrismaService } from '../../prisma/prisma.service';

export interface ArtifactFile {
  body: Readable;
  contentType: string;
  filename: string;
}

const CONTENT_TYPES: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.webm': 'video/webm',
  '.mp4': 'video/mp4',
  '.zip': 'application/zip',
  '.json': 'application/json',
  '.txt': 'text/plain; charset=utf-8',
  '.log': 'text/plain; charset=utf-8',
};

export function contentTypeFor(filename: string): string {
  return CONTENT_TYPES[extname(filename).toLowerCase()] ?? 'application/octet-stream';
}

@Injectable()
export class TestRunArtifactsService {
  private readonly client: S3Client | null;
  private readonly bucket: string;

  constructor(
    config: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    const endpoint = config.get<string>('S3_ENDPOINT')?.trim();
    const bucket = config.get<string>('S3_BUCKET')?.trim();
    if (!endpoint || !bucket) {
      this.client = null;
      this.bucket = '';
      return;
    }

    this.bucket = bucket;
    this.client = new S3Client({
      region: config.get<string>('S3_REGION')?.trim() || 'us-east-1',
      endpoint,
      forcePathStyle: config.get<string>('S3_FORCE_PATH_STYLE') !== 'false',
      credentials: {
        accessKeyId: config.get<string>('S3_ACCESS_KEY_ID') ?? '',
        secretAccessKey: config.get<string>('S3_SECRET_ACCESS_KEY') ?? '',
      },
    });
  }

  async getArtifact(runId: string, resultId: string, index: number): Promise<ArtifactFile> {
    if (!Number.isInteger(index) || index < 0) {
      throw new BadRequestException('Index artefak tidak valid');
    }

    const result = await this.prisma.testRunResult.findFirst({
      where: { id: resultId, runId },
      select: { artifacts: true },
    });
    if (!result) {
      throw new NotFoundException(`Test result ${resultId} not found pada run ${runId}`);
    }

    const key = result.artifacts[index];
    if (!key) {
      throw new NotFoundException(`Artefak index ${index} tidak ditemukan`);
    }
    if (this.client === null) {
      throw new ServiceUnavailableException('Penyimpanan artefak (S3/MinIO) belum dikonfigurasi');
    }

    try {
      const response = await this.client.send(
        new GetObjectCommand({ Bucket: this.bucket, Key: key }),
      );
      if (!response.Body) {
        throw new NotFoundException(`Artefak ${key} tidak ditemukan`);
      }
      return {
        body: response.Body as Readable,
        contentType: contentTypeFor(key),
        filename: basename(key),
      };
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new NotFoundException(`Artefak ${key} tidak dapat diambil dari penyimpanan`);
    }
  }
}
