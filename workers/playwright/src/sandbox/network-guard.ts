const METADATA_HOSTS = new Set([
  'metadata',
  'metadata.google.internal',
  'instance-data',
]);

function isBlockedIpv4(host: string): boolean {
  const match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  if (!match) {
    return false;
  }
  const [a, b] = [Number(match[1]), Number(match[2])];
  return (
    a === 0
    || a === 10
    || a === 127
    || (a === 169 && b === 254)
    || (a === 172 && b >= 16 && b <= 31)
    || (a === 192 && b === 168)
  );
}

function isBlockedIpv6(host: string): boolean {
  const value = host.replace(/^\[|\]$/g, '').toLowerCase();
  return (
    value === '::'
    || value === '::1'
    || value.startsWith('fe80')
    || value.startsWith('fc')
    || value.startsWith('fd')
  );
}

export function isBlockedHost(host: string): boolean {
  const normalized = host.toLowerCase();
  if (METADATA_HOSTS.has(normalized)) {
    return true;
  }
  if (normalized === 'localhost' || normalized.endsWith('.localhost')) {
    return true;
  }
  if (normalized.includes(':')) {
    return isBlockedIpv6(normalized);
  }
  return isBlockedIpv4(normalized);
}

export interface TargetGuardOptions {
  allowedHosts: string[];
}

export function assertAllowedTarget(rawUrl: string, options: TargetGuardOptions): URL {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    throw new Error(`URL tidak valid: ${rawUrl}`);
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error('Hanya URL http atau https yang diizinkan');
  }
  if (url.username.length > 0 || url.password.length > 0) {
    throw new Error('URL tidak boleh berisi kredensial');
  }

  const host = url.hostname.toLowerCase();
  if (METADATA_HOSTS.has(host)) {
    throw new Error(`Host ${host} diblokir oleh sandbox`);
  }

  const allowed = options.allowedHosts.map((item) => item.toLowerCase());
  if (allowed.includes(host)) {
    return url;
  }

  if (isBlockedHost(host)) {
    throw new Error(`Host ${host} diblokir oleh sandbox (alamat privat/lokal)`);
  }
  throw new Error(`Host ${host} tidak ada di allowlist environment`);
}
