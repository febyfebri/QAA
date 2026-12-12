import type { Page } from 'playwright';
import type { TestCaseDefinition, TestStep } from '@qa/shared';

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

async function executeStep(
  page: Page,
  step: TestStep,
  baseUrl: string,
  timeoutMs: number,
): Promise<void> {
  switch (step.action) {
    case 'navigate': {
      const target = new URL(step.url, baseUrl);
      if (target.protocol !== 'http:' && target.protocol !== 'https:') {
        throw new Error('URL tujuan harus http atau https');
      }
      await page.goto(target.toString(), {
        waitUntil: 'domcontentloaded',
        timeout: timeoutMs,
      });
      return;
    }
    case 'click':
      await page.locator(step.selector).click({ timeout: timeoutMs });
      return;
    case 'type':
      await page.locator(step.selector).fill(step.value, { timeout: timeoutMs });
      return;
    case 'assertVisible':
      await page.locator(step.selector).waitFor({ state: 'visible', timeout: timeoutMs });
      return;
    case 'assertText': {
      const locator = page.locator(step.selector);
      await locator.waitFor({ state: 'visible', timeout: timeoutMs });
      const text = await locator.textContent({ timeout: timeoutMs });
      if (text === null || !text.includes(step.expected)) {
        throw new Error('Teks yang diharapkan tidak ditemukan');
      }
      return;
    }
  }
}

export async function executeTest(
  page: Page,
  test: TestCaseDefinition,
  baseUrl: string,
  timeoutMs: number,
): Promise<void> {
  page.setDefaultTimeout(timeoutMs);

  for (const [index, step] of test.steps.entries()) {
    try {
      await executeStep(page, step, baseUrl, timeoutMs);
    } catch (error) {
      throw new Error(`Step ${index + 1} (${step.action}) gagal: ${errorMessage(error)}`);
    }
  }
}
