import { resolve, sep } from 'node:path';

export function resolveWorkspacePath(workspaceRoot: string, relativePath: string): string {
  if (relativePath.trim().length === 0) {
    throw new Error('Path file tidak boleh kosong');
  }
  if (relativePath.includes('\0')) {
    throw new Error('Path file mengandung karakter tidak valid');
  }

  const root = resolve(workspaceRoot);
  const target = resolve(root, relativePath);
  if (target !== root && !target.startsWith(`${root}${sep}`)) {
    throw new Error(`Path keluar dari workspace: ${relativePath}`);
  }
  return target;
}
