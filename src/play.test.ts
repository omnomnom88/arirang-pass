// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { START_TIMEOUT_MS } from './audio';

const html = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8');
const NOTE = 'Sound will turn on when you press Play';

/** Loads the page and its script with an AudioContext whose resume() answers as given. */
async function openPage(resumeResult: () => Promise<void>) {
  const resume = vi.fn(resumeResult);
  vi.stubGlobal(
    'AudioContext',
    class {
      state = 'suspended';
      resume = resume;
    },
  );
  const page = new DOMParser().parseFromString(html, 'text/html');
  document.body.innerHTML = page.body.innerHTML;
  await import('./main');
  return { resume, play: document.querySelector<HTMLButtonElement>('.play')! };
}

/** Collects uncaught errors and rejections until the test ends. */
function watchErrors() {
  const errors = vi.fn();
  window.addEventListener('error', errors);
  process.on('unhandledRejection', errors);
  onTestFinished(() => {
    window.removeEventListener('error', errors);
    process.off('unhandledRejection', errors);
  });
  return errors;
}

const settle = () => new Promise((done) => setTimeout(done));
const state = () => ({ state: document.body.dataset.state, audio: document.body.dataset.audio });

describe('Play', () => {
  beforeEach(() => {
    // jsdom has no canvas drawing.
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    vi.resetModules();
    delete document.body.dataset.state;
    delete document.body.dataset.audio;
  });

  it('starts playing with sound and removes the sound note once resume resolves', async () => {
    const { resume, play } = await openPage(() => Promise.resolve());
    expect(state().state).toBeUndefined();
    expect(document.body.textContent).toContain(NOTE);

    play.click();
    await settle();

    expect(resume).toHaveBeenCalledOnce();
    expect(state()).toEqual({ state: 'playing', audio: 'true' });
    expect(document.body.textContent).not.toContain(NOTE);
    expect(play.hidden).toBe(true);
    expect(document.querySelectorAll('#strings button')).toHaveLength(6);
  });

  it('plays silently, with no uncaught error, when resume rejects', async () => {
    const errors = watchErrors();
    const consoleError = vi.spyOn(console, 'error');
    const { play } = await openPage(() => Promise.reject(new Error('not allowed')));

    play.click();
    await settle();

    expect(state()).toEqual({ state: 'playing', audio: 'false' });
    expect(document.querySelector('.msg')!.textContent).toContain('Sound could not start');
    expect(errors).not.toHaveBeenCalled();
    expect(consoleError).not.toHaveBeenCalled();
  });

  it('plays silently when resume never answers', async () => {
    vi.useFakeTimers();
    const { play } = await openPage(() => new Promise(() => {}));

    play.click();
    await vi.advanceTimersByTimeAsync(START_TIMEOUT_MS);

    expect(state()).toEqual({ state: 'playing', audio: 'false' });
  });

  it('calls resume once when Play is clicked again, during and after the start', async () => {
    const { resume, play } = await openPage(() => Promise.resolve());

    play.click();
    play.click();
    await settle();
    play.click();
    await settle();

    expect(resume).toHaveBeenCalledOnce();
    expect(state()).toEqual({ state: 'playing', audio: 'true' });
  });
});
