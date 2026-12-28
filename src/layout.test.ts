// Layout needs a real browser: jsdom does not measure anything.
import chromiumPackage, { inflate, setupLambdaEnvironment } from '@sparticuz/chromium';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, type LaunchOptions, type Page } from 'playwright-core';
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

/** Opens the app from a dev server in a real browser; both close when the test ends. */
async function openPage(width: number, height: number): Promise<Page> {
  const server = await createServer({ logLevel: 'silent', server: { host: '127.0.0.1', port: 0 } });
  onTestFinished(() => server.close());
  await server.listen();

  const browser = await chromium.launch(await browserOptions());
  onTestFinished(() => browser.close());
  const page = await browser.newPage({ viewport: { width, height } });
  await page.goto(server.resolvedUrls!.local[0]!);
  await loaded(page);
  return page;
}

/** Waits for the real browser to fetch and decode every sound, which enables Play. */
const loaded = (page: Page) => page.locator('.play:enabled').waitFor();

const boxOf = async (page: Page, selector: string) => (await page.locator(selector).boundingBox())!;

it('puts the painting above the strings on a 390×844 phone, with Play inside the viewport', async () => {
  const page = await openPage(390, 844);

  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);

  const paint = await boxOf(page, '.paint');
  const strings = await boxOf(page, '.strings');
  expect(paint.y + paint.height).toBeLessThanOrEqual(strings.y);
  expect(paint.height / 844).toBeGreaterThan(0.28);
  expect(paint.height / 844).toBeLessThan(0.32);
  expect(await page.getByText('Sound will turn on when you press Play').isVisible()).toBe(true);

  const box = (await page.getByRole('button', { name: 'Play', exact: true }).boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(390);
  expect(box.y + box.height).toBeLessThanOrEqual(844);
}, 60_000);

it('puts the painting beside the strings at 1280×720, without scrolling', async () => {
  const page = await openPage(1280, 720);

  const paint = await boxOf(page, '.paint');
  const strings = await boxOf(page, '.strings');
  expect(paint.x + paint.width).toBeLessThanOrEqual(strings.x);
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(720);
}, 60_000);

it('replaces Play and its note with a playing state, keeping the strings in place', async () => {
  const page = await openPage(1280, 720);
  const errors: Error[] = [];
  page.on('pageerror', (error) => errors.push(error));
  const before = await boxOf(page, '.strings');

  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await page.locator('body[data-state="playing"]').waitFor();

  expect(await page.locator('.play').isVisible()).toBe(false);
  expect(await page.getByText('Sound will turn on when you press Play').count()).toBe(0);
  expect(await boxOf(page, '.strings')).toEqual(before);
  expect(errors).toEqual([]);
}, 60_000);

it.each([
  [1280, 720],
  [390, 844],
])('draws the falling notes on the strings and the pluck line at %i×%i', async (width, height) => {
  const page = await openPage(width, height);
  // No sound, as when the browser refuses to resume, and a clock the test controls.
  await page.clock.install({ time: 0 });
  await page.addInitScript(() => {
    window.AudioContext.prototype.resume = () => Promise.reject(new Error('not allowed'));
  });
  await page.reload();
  await loaded(page);
  await page.clock.pauseAt(1000);
  const before = await boxOf(page, '.strings');
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await page.locator('canvas.notes').waitFor();
  await page.clock.runFor(5400);

  // String 1: the first big note is now on its bridge.
  const string = await boxOf(page, '.strings .s >> nth=0');
  const bridge = await boxOf(page, '.strings .bridge >> nth=0');
  const canvas = await boxOf(page, 'canvas.notes');
  const strings = await boxOf(page, '.strings');
  const paint = await boxOf(page, '.paint');
  const ink = await page.evaluate(
    ([x, y]) => {
      const notes = document.querySelector<HTMLCanvasElement>('canvas.notes')!;
      const scale = notes.width / notes.clientWidth;
      return [...notes.getContext('2d')!.getImageData(x! * scale, y! * scale, 1, 1).data];
    },
    [string.x + string.width / 2 - canvas.x, bridge.y - canvas.y],
  );
  // Within a frame of the line, well inside the big note.
  expect(ink).toEqual([27, 29, 31, 255]);
  // The app as built hands the pluck to the running song, which scores it.
  await page.keyboard.press('s');
  expect(await page.evaluate(() => document.body.dataset.hits)).toBe('1');

  // The canvas stays within the strings' panel, clear of the painting and Play's bar.
  expect(canvas.x).toBeGreaterThanOrEqual(strings.x);
  expect(canvas.y).toBeGreaterThanOrEqual(strings.y);
  expect(canvas.y + canvas.height).toBeLessThanOrEqual(strings.y + strings.height);
  const apart = width >= 800 ? paint.x + paint.width <= canvas.x : paint.y + paint.height <= canvas.y;
  expect(apart).toBe(true);
  // A note on the line ends above the keys.
  const key = await boxOf(page, '.strings .key >> nth=0');
  expect(bridge.y + 15).toBeLessThanOrEqual(key.y);
  if (width >= 800) expect(strings).toEqual(before);
}, 60_000);

it.each([
  [1280, 720],
  [390, 844],
])('shows the result alone, without overlap or scrolling sideways, at %i×%i', async (width, height) => {
  const page = await openPage(width, height);
  // A silent run on a clock the test controls, so the whole song takes no time.
  await page.clock.install({ time: 0 });
  await page.addInitScript(() => {
    window.AudioContext.prototype.resume = () => Promise.reject(new Error('not allowed'));
  });
  await page.reload();
  await loaded(page);
  await page.clock.pauseAt(1000);
  const panel = await boxOf(page, '.paint canvas');
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await page.locator('canvas.notes').waitFor();
  await page.clock.fastForward(50_000);
  await page.clock.runFor(100);
  await page.locator('#result').waitFor();

  for (const selector of ['.paint', '.strings', '.play', '.pause', '.msg', '.sub']) {
    expect(await page.locator(selector).isVisible(), selector).toBe(false);
  }
  const painting = await boxOf(page, '#result canvas');
  const score = await boxOf(page, '#result .score');
  const line = await boxOf(page, '#result .result-line');
  const again = await boxOf(page, '#result .again');
  // Large: wider than the painting during the song, or nearly all of a phone.
  expect(painting.width).toBeGreaterThan(width >= 800 ? panel.width : width * 0.8);
  expect(painting.y + painting.height).toBeLessThanOrEqual(score.y);
  expect(score.y + score.height).toBeLessThanOrEqual(line.y);
  expect(line.y + line.height).toBeLessThanOrEqual(again.y);
  expect(again.y + again.height).toBeLessThanOrEqual(height);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(height);

  await page.getByRole('button', { name: 'Play again' }).click();
  await page.locator('body[data-state="playing"]').waitFor();
  expect(await page.locator('#result').isVisible()).toBe(false);
  expect(await page.locator('.strings').isVisible()).toBe(true);
}, 60_000);

it('lights the key of a plucked string, and swings its line less with reduced motion', async () => {
  const page = await openPage(1280, 720);
  // Plucks and reads in the same task, long before the 450 ms end.
  const pluck = () =>
    page.evaluate(() => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'd' }));
      const string = document.querySelectorAll('.strings button')[1]!;
      const line = string.querySelector('.line')!;
      const on = string.classList.contains('on');
      const swing = string.classList.contains('swing');
      const keyBackground = getComputedStyle(string.querySelector('.key')!).backgroundColor;
      const animation = getComputedStyle(line).animationName;
      // Steps through the swing to find how far the line gets from rest.
      let peak = 0;
      for (const running of line.getAnimations()) {
        running.pause();
        const end = Number(running.effect!.getComputedTiming().duration);
        for (let time = 0; time <= end; time += 5) {
          running.currentTime = time;
          peak = Math.max(peak, Math.abs(new DOMMatrix(getComputedStyle(line).transform).m41));
        }
      }
      return { on, swing, keyBackground, animation, peak };
    });
  const indigo = 'rgb(42, 58, 120)'; // #2a3a78
  const lit = { on: true, swing: true, keyBackground: indigo };

  expect(await pluck()).toEqual({ ...lit, animation: 'swing', peak: 6 });
  await page.waitForFunction(() => !document.querySelector('.on'));
  const restingKey = page.locator('.strings button .key').nth(1);
  expect(await restingKey.evaluate((key) => getComputedStyle(key).backgroundColor)).not.toBe(indigo);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  const reduced = await pluck();
  expect(reduced).toMatchObject({ ...lit, animation: 'swing-small' });
  expect(reduced.peak).toBeGreaterThan(0);
  expect(reduced.peak).toBeLessThanOrEqual(2);
}, 60_000);
