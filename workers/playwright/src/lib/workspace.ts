import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { join } from 'node:path';

export interface Workspace {
  dir: string;
  cleanup(): Promise<void>;
}

function safePrefix(jobId: string): string {
  const cleaned = jobId.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 40);
  return cleaned.length > 0 ? cleaned : 'job';
}

export async function createWorkspace(root: string, jobId: string): Promise<Workspace> {
  await mkdir(root, { recursive: true });
  const dir = await mkdtemp(join(root, `${safePrefix(jobId)}-`));
  let cleaned = false;

  return {
    dir,
    async cleanup(): Promise<void> {
      if (cleaned) {
        return;
      }
      cleaned = true;
      await rm(dir, { recursive: true, force: true });
    },
  };
}
