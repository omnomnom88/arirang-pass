// Layout needs a real browser: jsdom does not measure anything.
import chromiumPackage, { inflate, setupLambdaEnvironment } from '@sparticuz/chromium';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, type LaunchOptions } from 'playwright-core';
import { createServer } from 'vite';
import { expect, it, onTestFinished } from 'vitest';

/**
 * On Linux x64 (CI, containers) the browser comes with `npm install`, system libraries included.
 * Elsewhere the installed Google Chrome is used, or the one CHROME_PATH names.
 */
async function browserOptions(): Promise<LaunchOptions> {
  if (process.env.CHROME_PATH) return { executablePath: process.env.CHROME_PATH };
  if (process.platform !== 'linux' || process.arch !== 'x64') return { channel: 'chrome' };

  // The package unpacks its system libraries only on AWS Lambda unless asked.
  const bin = fileURLToPath(new URL('../bin/', import.meta.resolve('@sparticuz/chromium')));
  await inflate(join(bin, 'al2023.tar.br'));
  setupLambdaEnvironment(join(tmpdir(), 'al2023', 'lib'));
  return { executablePath: await chromiumPackage.executablePath(), args: chromiumPackage.args };
}

it('fits a 390×844 phone, with the Play button inside the viewport', async () => {
  const server = await createServer({ logLevel: 'silent', server: { host: '127.0.0.1', port: 0 } });
  onTestFinished(() => server.close());
  await server.listen();

  const browser = await chromium.launch(await browserOptions());
  onTestFinished(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.goto(server.resolvedUrls!.local[0]!);

  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);

  const box = (await page.getByRole('button', { name: 'Play', exact: true }).boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(390);
  expect(box.y + box.height).toBeLessThanOrEqual(844);
}, 60_000);
