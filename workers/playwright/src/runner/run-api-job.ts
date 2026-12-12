import type { ApiRunJob, ApiStepDefinition, TestResult } from '@qa/shared';
import type { Logger } from '../lib/logger';
import { resolveAndAssertTarget } from '../sandbox/network-guard';

export interface ApiRunDeps {
  logger: Logger;
  timeoutMs?: number;
  signal?: AbortSignal;
  secretVariables?: { key: string; value: string }[];
}

interface StepContext {
  status: number;
  durationMs: number;
  bodyText: string;
  json: unknown;
}

type Variables = Map<string, string>;

function resolveTemplate(input: string, variables: Variables): string {
  return input.replace(/\{\{\s*([^}]+?)\s*\}\}/g, (match, rawKey: string) => {
    const value = variables.get(rawKey.trim().toLowerCase());
    if (value === undefined) {
      throw new Error(`Variabel {{${rawKey.trim()}}} belum didefinisikan`);
    }
    return value;
  });
}

function absoluteUrl(rawUrl: string, baseUrl: string): URL {
  const resolved = rawUrl.startsWith('http://') || rawUrl.startsWith('https://')
    ? rawUrl
    : `${baseUrl.replace(/\/+$/, '')}/${rawUrl.replace(/^\/+/, '')}`;
  const url = new URL(resolved);
  url.pathname = url.pathname.replace(/\/{2,}/g, '/');
  return url;
}

const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);
const MAX_REDIRECTS = 5;

async function guardedFetch(
  initialUrl: URL,
  init: RequestInit,
  allowedHosts: string[],
): Promise<Response> {
  let url = initialUrl;
  let method = init.method ?? 'GET';
  let body = init.body;

  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    await resolveAndAssertTarget(url.toString(), { allowedHosts });
    const response = await fetch(url, { ...init, method, body, redirect: 'manual' });
    if (!REDIRECT_STATUSES.has(response.status)) {
      return response;
    }
    const location = response.headers.get('location');
    if (location === null) {
      return response;
    }
    url = new URL(location, url);
    if (
      response.status === 303
      || ((response.status === 301 || response.status === 302) && method !== 'GET' && method !== 'HEAD')
    ) {
      method = 'GET';
      body = undefined;
    }
  }
  throw new Error('Terlalu banyak redirect');
}

export function getJsonPath(value: unknown, path: string): unknown {
  if (!path.startsWith('$')) {
    return undefined;
  }
  const tokens = path.slice(1).match(/(?:\.[^.[\]]+)|(?:\[\d+\])/g) ?? [];
  let current: unknown = value;
  for (const token of tokens) {
    if (token.startsWith('[')) {
      const index = Number(token.slice(1, -1));
      if (!Array.isArray(current)) {
        return undefined;
      }
      current = current[index];
    } else {
      const key = token.slice(1);
      if (typeof current !== 'object' || current === null) {
        return undefined;
      }
      current = (current as Record<string, unknown>)[key];
    }
  }
  return current;
}

function evaluateExpectation(text: string, context: StepContext): { ok: boolean; actual: string } {
  const expectation = text.trim();

  const statusMatch = /^status code (?:equals|is|==|=)\s*(\d{3})$/i.exec(expectation);
  if (statusMatch) {
    return { ok: context.status === Number(statusMatch[1]), actual: String(context.status) };
  }

  const timeMatch = /^response time (?:is )?(?:less than|under|<)\s*(\d+)\s*ms$/i.exec(expectation);
  if (timeMatch) {
    return { ok: context.durationMs < Number(timeMatch[1]), actual: `${context.durationMs}ms` };
  }

  const existsMatch = /^json\s+(\$[^\s]+)\s+exists$/i.exec(expectation);
  if (existsMatch) {
    const value = getJsonPath(context.json, existsMatch[1]!);
    return {
      ok: value !== undefined,
      actual: value === undefined ? 'undefined' : JSON.stringify(value),
    };
  }

  const equalsMatch = /^json\s+(\$[^\s]+)\s+equals\s+(.+)$/i.exec(expectation);
  if (equalsMatch) {
    const value = getJsonPath(context.json, equalsMatch[1]!);
    const actual = value === undefined ? 'undefined' : JSON.stringify(value);
    return { ok: actual === JSON.stringify(equalsMatch[2]), actual };
  }

  const containsMatch = /^body contains\s+(.+)$/i.exec(expectation);
  if (containsMatch) {
    const needle = containsMatch[1]!;
    return { ok: context.bodyText.includes(needle), actual: context.bodyText.slice(0, 120) };
  }

  return { ok: false, actual: `expectation tidak didukung: ${text}` };
}

function parseJson(bodyText: string): unknown {
  if (bodyText.trim().length === 0) {
    return undefined;
  }
  try {
    return JSON.parse(bodyText) as unknown;
  } catch {
    return undefined;
  }
}

async function runStep(
  step: ApiStepDefinition,
  variables: Variables,
  baseUrl: string,
  deps: ApiRunDeps,
): Promise<void> {
  const url = absoluteUrl(resolveTemplate(step.url, variables), baseUrl);
  for (const param of step.params) {
    if (param.enabled) {
      url.searchParams.append(resolveTemplate(param.key, variables), resolveTemplate(param.value, variables));
    }
  }

  const headers = new Headers();
  for (const header of step.headers) {
    if (header.enabled) {
      headers.set(resolveTemplate(header.key, variables), resolveTemplate(header.value, variables));
    }
  }

  let body: string | FormData | undefined;
  if (step.bodyType === 'json') {
    const json = resolveTemplate(step.body, variables);
    if (json.trim().length > 0) {
      body = json;
      if (!headers.has('content-type')) {
        headers.set('content-type', 'application/json');
      }
    }
  } else if (step.bodyType === 'multipart') {
    const form = new FormData();
    for (const field of step.formFields) {
      if (field.kind === 'file') {
        throw new Error(`File upload belum didukung (${field.key})`);
      }
      form.append(field.key, resolveTemplate(field.value, variables));
    }
    body = form;
  }

  const timeoutSignal = AbortSignal.timeout(deps.timeoutMs ?? 30_000);
  const signal = deps.signal ? AbortSignal.any([deps.signal, timeoutSignal]) : timeoutSignal;

  const allowedHosts = [new URL(baseUrl).hostname];
  const startedAt = Date.now();
  const response = await guardedFetch(
    url,
    {
      method: step.method,
      headers,
      body,
      signal,
    },
    allowedHosts,
  );
  const bodyText = await response.text();
  const durationMs = Date.now() - startedAt;
  const json = parseJson(bodyText);

  deps.logger.info('api.step', {
    name: step.name,
    method: step.method,
    url: url.toString(),
    status: response.status,
    durationMs,
  });

  const context: StepContext = { status: response.status, durationMs, bodyText, json };
  const failures = step.expectations
    .map((expectation) => ({ expectation, result: evaluateExpectation(expectation.text, context) }))
    .filter(({ result }) => !result.ok)
    .map(({ expectation, result }) => `${expectation.text} (actual: ${result.actual})`);

  for (const extraction of step.extractions) {
    const value = getJsonPath(json, extraction.path);
    if (value !== undefined) {
      variables.set(extraction.variable.toLowerCase(), String(value));
    }
  }

  if (failures.length > 0) {
    throw new Error(`Expectation gagal: ${failures.join('; ')}`);
  }
}

export async function runApiJob(job: ApiRunJob, deps: ApiRunDeps): Promise<TestResult[]> {
  const variables: Variables = new Map();
  for (const variable of [...job.variables, ...(deps.secretVariables ?? [])]) {
    variables.set(variable.key.toLowerCase(), variable.value);
  }
  variables.set('baseurl', job.baseUrl);

  const timeoutMs = job.timeoutMs > 0 ? job.timeoutMs : 30_000;
  const results: TestResult[] = [];

  for (const test of job.apiTests) {
    const startedAt = Date.now();
    let error: string | null = null;

    for (const step of test.steps) {
      try {
        await runStep(step, variables, job.baseUrl, { ...deps, timeoutMs });
      } catch (stepError) {
        error = `${step.name}: ${stepError instanceof Error ? stepError.message : String(stepError)}`;
        break;
      }
    }

    results.push({
      testCaseId: test.testCaseId,
      name: test.name,
      status: error === null ? 'passed' : 'failed',
      durationMs: Date.now() - startedAt,
      error,
      artifacts: [],
    });
  }

  return results;
}
