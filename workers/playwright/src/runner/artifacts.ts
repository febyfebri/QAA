import { readFile } from 'node:fs/promises';
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import type { S3Config } from '../config';

export interface ArtifactStore {
  upload(filePath: string, key: string, contentType: string): Promise<string>;
  destroy(): void;
}

function safeSegment(value: string): string {
  const cleaned = value.replace(/[^a-zA-Z0-9._-]/g, '-').slice(0, 80);
  return cleaned.length > 0 ? cleaned : 'unknown';
}

export function artifactKey(runId: string, testCaseId: string, filename: string): string {
  return `runs/${safeSegment(runId)}/${safeSegment(testCaseId)}/${safeSegment(filename)}`;
}

export function createS3Client(config: S3Config): S3Client {
  return new S3Client({
    region: config.region,
    endpoint: config.endpoint,
    forcePathStyle: config.forcePathStyle,
    credentials: {
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
    },
  });
}

export function createArtifactStore(config: S3Config | null): ArtifactStore | null {
  if (config === null) {
    return null;
  }

  const client = createS3Client(config);

  return {
    async upload(filePath, key, contentType): Promise<string> {
      const body = await readFile(filePath);
      await client.send(
        new PutObjectCommand({
          Bucket: config.bucket,
          Key: key,
          Body: body,
          ContentType: contentType,
        }),
      );
      return key;
    },
    destroy(): void {
      client.destroy();
    },
  };
}
