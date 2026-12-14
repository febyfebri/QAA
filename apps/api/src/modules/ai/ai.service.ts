import { BadGatewayException, Inject, Injectable } from '@nestjs/common';
import type {
  ApiTestCaseStep,
  TestCaseCodeDraft,
  TestCaseDraft,
  UiTestCaseStep,
} from '@qa/shared';
import {
  TEST_CASE_PRIORITIES,
  TEST_CASE_TYPES,
} from '../test-cases/test-case.constants';
import type { CreateTestCaseDraftDto } from './dto/create-test-case-draft.dto';
import type { AiProvider } from './ai.provider';

const MAX_STEPS = 50;
const MAX_API_STEPS = 50;
const MAX_CODE_FILES = 10;
const MAX_FILE_BYTES = 100_000;
const MAX_TEXT = 2_000;
const API_METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as const;

const SYSTEM_PROMPT = `Kamu adalah QA engineer senior. Buat draft test case dari permintaan user.

Keluarkan HANYA JSON valid tanpa markdown, dengan bentuk:
{
  "name": string,
  "description": string,
  "type": "UI" | "API",
  "priority": "Low" | "Medium" | "High" | "Critical",
  "steps": [{ "action": string, "target": string, "value": string, "expected": string }],
  "apiSteps": [{ "name": string, "method": "GET" | "POST" | "PUT" | "PATCH" | "DELETE", "url": string, "params": [{ "key": string, "value": string }], "headers": [{ "key": string, "value": string }], "bodyType": "json" | "multipart" | "none", "body": string, "expectations": [string], "extractions": [{ "path": string, "variable": string }] }],
  "code": { "entry": string, "files": [{ "path": string, "content": string }] } | null,
  "notes": string
}

Aturan:
- Jangan pernah menulis secret, token, password, atau API key nyata. Gunakan placeholder seperti {{baseUrl}}, {{username}}, atau {{token}}.
- Untuk UI, isi "steps" dengan aksi: Navigate, Click, Type, Select, Hover, Assert Text, Assert Visible, Assert URL, Assert Count, Wait.
- Selector harus nyata: prioritaskan data-testid, id, name, aria-label, atau role. Jangan memakai deskripsi seperti "Input email" atau "Tombol Login" sebagai target.
- Jika user memberikan konteks HTML/DOM atau daftar selector, ambil selector dari konteks itu. Jangan mengarang selector yang tidak ada di konteks.
- Untuk Navigate, target harus URL nyata (diawali http:// atau https://), bukan kata seperti "Browser".
- Untuk Assert URL, isi value dengan fragmen URL yang diharapkan (misalnya "/dashboard"), bukan "Browser URL".
- Untuk API, isi "apiSteps" dengan URL yang memakai {{baseUrl}}, serta params, headers, bodyType, dan body sesuai permintaan user.
- Expectation API hanya boleh memakai format yang didukung: "Status code equals N", "Response time less than N ms", "JSON $.path exists", "JSON $.path equals <nilai>", atau "Body contains <teks>". Jangan memakai format lain.
- Extraction memakai JSONPath, misalnya "$.id"."
- Isi "code" hanya jika user meminta kode Playwright; entry harus path relatif.
- Jangan mengarang nama modul atau endpoint yang tidak diberikan user.`;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value.trim().slice(0, MAX_TEXT) : '';
}

function extractJson(text: string): unknown {
  const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(text);
  const candidate = fenced?.[1] ?? text;
  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  if (start < 0 || end <= start) {
    throw new BadGatewayException('AI tidak mengembalikan JSON yang valid');
  }
  try {
    return JSON.parse(candidate.slice(start, end + 1)) as unknown;
  } catch {
    throw new BadGatewayException('AI mengembalikan JSON yang tidak dapat diparse');
  }
}

function normalizeSteps(value: unknown): UiTestCaseStep[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value
    .filter(isRecord)
    .slice(0, MAX_STEPS)
    .map((item, index) => ({
      id: String(index + 1),
      action: asString(item.action) || 'Click',
      target: asString(item.target),
      value: asString(item.value),
      expected: asString(item.expected),
      enabled: item.enabled !== false,
    }))
    .filter((step) => step.target.length > 0 || step.action === 'Navigate');
}

function normalizeKeyValues(value: unknown): { key: string; value: string; enabled: boolean }[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value
    .filter(isRecord)
    .slice(0, 50)
    .map((item) => ({
      key: asString(item.key),
      value: asString(item.value),
      enabled: item.enabled !== false,
    }))
    .filter((item) => item.key.length > 0);
}

function normalizeApiSteps(value: unknown): ApiTestCaseStep[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value
    .filter(isRecord)
    .slice(0, MAX_API_STEPS)
    .map((item, index): ApiTestCaseStep => {
      const method = typeof item.method === 'string' && API_METHODS.includes(item.method as (typeof API_METHODS)[number])
        ? (item.method as ApiTestCaseStep['method'])
        : 'GET';
      return {
        id: String(index + 1),
        name: asString(item.name) || `Step ${index + 1}`,
        method,
        url: asString(item.url),
        params: normalizeKeyValues(item.params),
        headers: normalizeKeyValues(item.headers),
        bodyType: item.bodyType === 'json' || item.bodyType === 'multipart' ? item.bodyType : 'none',
        body: typeof item.body === 'string' ? item.body.slice(0, MAX_FILE_BYTES) : '',
        formFields: [],
        expectations: Array.isArray(item.expectations)
          ? item.expectations
              .map((expectation, expectationIndex) => {
                const text = typeof expectation === 'string'
                  ? expectation
                  : isRecord(expectation)
                    ? asString(expectation.text)
                    : '';
                return { id: String(expectationIndex + 1), text, actual: 'Pending' };
              })
              .filter((expectation) => expectation.text.length > 0)
              .slice(0, 20)
          : [],
        extractions: Array.isArray(item.extractions)
          ? item.extractions
              .filter(isRecord)
              .map((extraction, extractionIndex) => ({
                id: String(extractionIndex + 1),
                path: asString(extraction.path),
                variable: asString(extraction.variable),
              }))
              .filter((extraction) => extraction.path.length > 0 && extraction.variable.length > 0)
              .slice(0, 20)
          : [],
      };
    })
    .filter((step) => step.url.length > 0);
}

function safeRelativePath(value: string): string | null {
  if (value.length === 0 || value.startsWith('/') || value.includes('\0')) {
    return null;
  }
  const segments = value.split(/[\\/]/).filter((segment) => segment !== '' && segment !== '.');
  if (segments.length === 0 || segments.includes('..')) {
    return null;
  }
  return segments.join('/');
}

function normalizeCode(value: unknown): TestCaseCodeDraft | null {
  if (!isRecord(value)) {
    return null;
  }
  const files = Array.isArray(value.files)
    ? value.files
        .filter(isRecord)
        .slice(0, MAX_CODE_FILES)
        .map((file) => ({
          path: safeRelativePath(asString(file.path)),
          content: typeof file.content === 'string' ? file.content.slice(0, MAX_FILE_BYTES) : '',
        }))
        .filter((file): file is { path: string; content: string } => file.path !== null)
    : [];
  if (files.length === 0) {
    return null;
  }
  const entry = safeRelativePath(asString(value.entry)) ?? files[0]!.path;
  return {
    entry: files.some((file) => file.path === entry) ? entry : files[0]!.path,
    files,
  };
}

export function parseTestCaseDraft(text: string, requestedType?: string): TestCaseDraft {
  const raw = extractJson(text);
  if (!isRecord(raw)) {
    throw new BadGatewayException('AI harus mengembalikan object JSON');
  }

  const type = requestedType === 'API' || requestedType === 'UI'
    ? requestedType
    : typeof raw.type === 'string' && TEST_CASE_TYPES.includes(raw.type as (typeof TEST_CASE_TYPES)[number])
      ? (raw.type as TestCaseDraft['type'])
      : 'UI';
  const priority = typeof raw.priority === 'string' && TEST_CASE_PRIORITIES.includes(raw.priority as (typeof TEST_CASE_PRIORITIES)[number])
    ? (raw.priority as TestCaseDraft['priority'])
    : 'Medium';

  const draft: TestCaseDraft = {
    name: asString(raw.name) || 'Draft test case',
    description: asString(raw.description),
    type,
    priority,
    steps: normalizeSteps(raw.steps),
    apiSteps: normalizeApiSteps(raw.apiSteps),
    code: normalizeCode(raw.code),
    notes: asString(raw.notes),
  };

  if (draft.steps.length === 0 && draft.apiSteps.length === 0 && draft.code === null) {
    throw new BadGatewayException('AI tidak menghasilkan langkah test yang valid');
  }
  return draft;
}

function buildUserPrompt(input: CreateTestCaseDraftDto): string {
  const lines = [`Permintaan: ${input.prompt.trim()}`];
  if (input.type) {
    lines.push(`Tipe yang diminta: ${input.type}`);
  }
  if (input.context?.trim()) {
    lines.push(`Konteks tambahan: ${input.context.trim()}`);
  }
  lines.push('Ingat: keluarkan JSON valid saja, tanpa markdown, dan tanpa secret nyata.');
  return lines.join('\n');
}

@Injectable()
export class AiService {
  constructor(@Inject('AI_PROVIDER') private readonly provider: AiProvider) {}

  async draftTestCase(input: CreateTestCaseDraftDto): Promise<TestCaseDraft> {
    const text = await this.provider.complete({
      system: SYSTEM_PROMPT,
      user: buildUserPrompt(input),
    });
    return parseTestCaseDraft(text, input.type);
  }
}
