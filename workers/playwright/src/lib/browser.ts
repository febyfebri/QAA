import { chromium, type Browser } from 'playwright';

export async function launchBrowser(headless: boolean): Promise<Browser> {
  return chromium.launch({
    headless,
    timeout: 30_000,
  });
}
