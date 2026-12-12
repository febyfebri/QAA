import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, test } from 'bun:test';
import { HeadObjectCommand } from '@aws-sdk/client-s3';
import { loadConfig } from '../src/config';
import { artifactKey, createArtifactStore, createS3Client } from '../src/runner/artifacts';

describe('artifactKey', () => {
  test('membersihkan segmen yang tidak aman untuk key S3', () => {
    expect(artifactKey('run 1', 'tc/1', 'trace.zip')).toBe('runs/run-1/tc-1/trace.zip');
  });
});

const s3 = loadConfig(process.env).s3;

test.skipIf(s3 === null)('mengunggah artefak ke S3/MinIO', async () => {
  if (s3 === null) {
    return;
  }

  const dir = await mkdtemp(join(tmpdir(), 'artifact-test-'));
  const file = join(dir, 'artifact.txt');
  await writeFile(file, 'hello s3');

  const store = createArtifactStore(s3);
  const client = createS3Client(s3);

  try {
    if (store === null) {
      throw new Error('Artifact store tidak tersedia');
    }
    const key = artifactKey('test-run', 'tc-001', 'artifact.txt');
    await store.upload(file, key, 'text/plain');

    const head = await client.send(
      new HeadObjectCommand({ Bucket: s3.bucket, Key: key }),
    );
    expect(head.ContentLength).toBe(8);
  } finally {
    store?.destroy();
    client.destroy();
    await rm(dir, { recursive: true, force: true });
  }
});
