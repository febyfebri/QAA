import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';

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

function parseTargetUrl(rawUrl: string): URL {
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
  return url;
}

function assertNotMetadata(host: string): void {
  if (METADATA_HOSTS.has(host)) {
    throw new Error(`Host ${host} diblokir oleh sandbox`);
  }
}

export function assertAllowedTarget(rawUrl: string, options: TargetGuardOptions): URL {
  const url = parseTargetUrl(rawUrl);
  const host = url.hostname.toLowerCase();
  assertNotMetadata(host);

  const allowed = options.allowedHosts.map((item) => item.toLowerCase());
  if (allowed.includes(host)) {
    return url;
  }

  if (isBlockedHost(host)) {
    throw new Error(`Host ${host} diblokir oleh sandbox (alamat privat/lokal)`);
  }
  throw new Error(`Host ${host} tidak ada di allowlist environment`);
}

/**
 * Untuk navigasi UI: host publik apa pun boleh, tetapi alamat privat/link-local
 * tetap diblokir kecuali memang ada di allowlist environment.
 */
export function assertPublicTarget(rawUrl: string, options: TargetGuardOptions): URL {
  const url = parseTargetUrl(rawUrl);
  const host = url.hostname.toLowerCase();
  assertNotMetadata(host);

  const allowed = options.allowedHosts.map((item) => item.toLowerCase());
  if (!allowed.includes(host) && isBlockedHost(host)) {
    throw new Error(`Host ${host} diblokir oleh sandbox (alamat privat/lokal)`);
  }
  return url;
}

export type HostResolver = (host: string) => Promise<string[]>;

const defaultResolver: HostResolver = async (host) => {
  const addresses = await lookup(host, { all: true, verbatim: true });
  return addresses.map((entry) => entry.address);
};

export interface ResolvedTargetOptions extends TargetGuardOptions {
  allowPrivateHosts?: boolean;
  allowAnyPublicHost?: boolean;
  resolver?: HostResolver;
}

export async function resolveAndAssertTarget(
  rawUrl: string,
  options: ResolvedTargetOptions,
): Promise<URL> {
  const url = options.allowAnyPublicHost === true
    ? assertPublicTarget(rawUrl, options)
    : assertAllowedTarget(rawUrl, options);
  if (options.allowPrivateHosts === true) {
    return url;
  }

  const host = url.hostname.toLowerCase();
  if (host === 'localhost' || isIP(host) !== 0) {
    return url;
  }

  const resolver = options.resolver ?? defaultResolver;
  let addresses: string[];
  try {
    addresses = await resolver(host);
  } catch {
    throw new Error(`DNS lookup gagal untuk ${host}`);
  }
  if (addresses.length === 0) {
    throw new Error(`DNS lookup tidak menghasilkan alamat untuk ${host}`);
  }
  for (const address of addresses) {
    if (isBlockedHost(address)) {
      throw new Error(`Host ${host} resolve ke alamat yang diblokir (${address})`);
    }
  }
  return url;
}
