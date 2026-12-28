// @vitest-environment jsdom
/** The page as it starts: main.ts loading the sounds and the painting with Play blocked. */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { SOUND_FILES, decodeFake, fileOf, soundResponse, stubFetch } from './fake-sounds';
import { FAILED_MESSAGE, READY_MESSAGE } from './loading';

const html = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8');
const settle = () => new Promise((done) => setTimeout(done));

describe('loading the sounds and the painting', () => {
  /** Each image the page asked for. jsdom itself never fetches images. */
  let images: FakeImage[] = [];
  /** How an image ends once its src is set; 'held' leaves it to the test. */
  let imageResult: 'load' | 'error' | 'held' = 'load';

  class FakeImage {
    onload: (() => void) | null = null;
    onerror: (() => void) | null = null;
    url = '';
    constructor() {
      images.push(this);
    }
    set src(url: string) {
      this.url = url;
      const result = imageResult;
      if (result !== 'held') queueMicrotask(() => (result === 'load' ? this.onload : this.onerror)!());
    }
  }

  beforeEach(() => {
    images = [];
    imageResult = 'load';
    vi.stubGlobal('Image', FakeImage);
    const page = new DOMParser().parseFromString(html, 'text/html');
    document.body.innerHTML = page.body.innerHTML;
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    vi.resetModules();
    document.body.innerHTML = '';
  });

  /** Starts the page; its listeners and timers are removed when the test finishes. */
  async function startPage() {
    const { teardown } = await import('./main');
    onTestFinished(teardown);
  }

  const play = () => document.querySelector<HTMLButtonElement>('.play')!;
  const status = () => document.querySelector('.msg')!.textContent;

  function stubAudioContext() {
    const resume = vi.fn(() => Promise.resolve());
    const decode = vi.fn(decodeFake);
    const created = vi.fn();
    const createBufferSource = vi.fn(() => ({
      playbackRate: { value: 1 },
      connect: () => {},
      start: () => {},
    }));
    vi.stubGlobal(
      'AudioContext',
      class {
        state = 'suspended';
        currentTime = 0;
        resume = resume;
        decodeAudioData = decode;
        createBufferSource = createBufferSource;
        createGain = () => ({ gain: { value: 1 }, connect: () => {} });
        constructor() {
          created();
        }
      },
    );
    return { resume, decode, created, createBufferSource };
  }

  /** A fetch whose answers are held back until release() is called for a file. */
  function heldFetch() {
    const waiting = new Map<string, () => void>();
    const fetch = stubFetch(async (url) => {
      await new Promise<void>((done) => waiting.set(fileOf(url), done));
      return soundResponse(url);
    });
    return { fetch, release: (file: string) => waiting.get(file)!() };
  }

  it('has Play disabled and says it is loading in the initial HTML', () => {
    expect(play().hasAttribute('disabled')).toBe(true);
    expect(status()).toBe('Loading sounds…');
  });

  it('starts on page load, without resume, and enables Play only after all ten files', async () => {
    const { resume, created, createBufferSource } = stubAudioContext();
    const { fetch, release } = heldFetch();
    await startPage();

    expect(created).toHaveBeenCalledOnce();
    expect(fetch).toHaveBeenCalledTimes(10);
    for (const file of SOUND_FILES.slice(0, -1)) release(file);
    await settle();
    expect(play().disabled).toBe(true);
    expect(status()).toBe('Loading sounds…');

    release(SOUND_FILES.at(-1)!);
    await settle();
    expect(play().disabled).toBe(false);
    expect(status()).toBe(READY_MESSAGE);
    expect(resume).not.toHaveBeenCalled();

    // A pluck uses the context that loaded the files.
    document.querySelector<HTMLButtonElement>('#strings button')!.click();
    expect(createBufferSource).toHaveBeenCalledOnce();
    expect(created).toHaveBeenCalledOnce();
  });

  it.each(['an HTTP 404', 'a rejected fetch', 'a rejected decode'])(
    'keeps Play disabled with the failure line after %s, with no retry or unhandled rejection',
    async (failure) => {
      const errors = vi.fn();
      process.on('unhandledRejection', errors);
      onTestFinished(() => void process.off('unhandledRejection', errors));
      const { decode } = stubAudioContext();
      const bad = 'assets/audio/deok.ogg';
      const fetch = stubFetch(async (url) => {
        if (fileOf(url) !== bad) return soundResponse(url);
        if (failure === 'a rejected fetch') throw new TypeError('network');
        return soundResponse(url, failure === 'an HTTP 404' ? 404 : 200);
      });
      if (failure === 'a rejected decode') {
        decode.mockImplementation(async (data) => {
          if (data === bad) throw new Error('not audio');
          return decodeFake(data);
        });
      }

      await startPage();
      await settle();

      expect(FAILED_MESSAGE).toBe('Some files failed to load. Reload the page to try again.');
      expect(play().disabled).toBe(true);
      expect(document.querySelector('.msg')!.classList.contains('err')).toBe(true);
      expect(images).toHaveLength(1);
      expect(status()).toBe(FAILED_MESSAGE);
      expect(fetch.mock.calls.map(([url]) => fileOf(url)).sort()).toEqual([...SOUND_FILES].sort());

      // Trying to play changes nothing.
      play().click();
      document.querySelector<HTMLButtonElement>('#strings button')!.click();
      await settle();

      expect(play().disabled).toBe(true);
      expect(status()).toBe(FAILED_MESSAGE);
      expect(document.body.dataset.state).toBeUndefined();
      expect(fetch).toHaveBeenCalledTimes(10);
      expect(errors).not.toHaveBeenCalled();
    },
  );

  it('enables Play with the ready line when mountain-pass.png and the sounds load', async () => {
    stubAudioContext();
    stubFetch();
    await startPage();
    await settle();

    expect(images).toHaveLength(1);
    expect(images[0]!.url).toContain('assets/images/mountain-pass.png');
    expect(play().disabled).toBe(false);
    expect(status()).toBe('Sound will turn on when you press Play');
    expect(document.querySelector('.msg')!.classList.contains('err')).toBe(false);
  });

  it('keeps Play disabled with the failure line when mountain-pass.png fails', async () => {
    imageResult = 'error';
    stubAudioContext();
    stubFetch();
    await startPage();
    await settle();

    expect(play().hasAttribute('disabled')).toBe(true);
    expect(status()).toBe('Some files failed to load. Reload the page to try again.');
    expect(document.querySelector('.msg')!.classList.contains('err')).toBe(true);
    expect(images).toHaveLength(1);
  });

  it('keeps Play disabled while only mountain-pass.png is still loading', async () => {
    imageResult = 'held';
    stubAudioContext();
    stubFetch();
    // Enabled in the markup, so that only the loading code can be what disables it.
    play().disabled = false;
    await startPage();
    await settle();

    expect(play().disabled).toBe(true);
    expect(status()).toBe('Loading sounds…');

    images[0]!.onload!();
    await settle();
    expect(play().disabled).toBe(false);
    expect(status()).toBe(READY_MESSAGE);
  });

  it('takes a pluck while loading without sounding it then or later', async () => {
    const { createBufferSource } = stubAudioContext();
    const { release } = heldFetch();
    await startPage();

    document.querySelector<HTMLButtonElement>('#strings button')!.click();
    expect(status()).toBe('Loading sounds…');
    expect(play().disabled).toBe(true);
    for (const file of SOUND_FILES) release(file);
    await settle();

    expect(createBufferSource).not.toHaveBeenCalled();
  });
});
