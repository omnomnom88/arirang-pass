// @vitest-environment jsdom
/** The page as main.ts wires it: hits in the song paint the loaded image, during and after it. */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { decodeFake, stubFetch } from './fake-sounds';
import { gridCells } from './painting';
import { NOTES } from './song';

const html = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8');
const settle = () => new Promise((done) => setTimeout(done));

const BIG = NOTES.filter((note) => note.size === 'big');

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.resetModules();
  document.body.innerHTML = '';
  window.history.replaceState(null, '', '/');
  for (const name of ['state', 'audio', 'hits', 'strokes']) delete document.body.dataset[name];
});

/** Starts the page with fake files, sound, canvases and frames. */
async function openPage() {
  const images: unknown[] = [];
  vi.stubGlobal(
    'Image',
    class {
      width = 1536;
      height = 1024;
      onload: (() => void) | null = null;
      constructor() {
        images.push(this);
      }
      set src(_: string) {
        queueMicrotask(() => this.onload!());
      }
    },
  );
  stubFetch();
  const node = () => ({
    gain: { value: 1, setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} },
    frequency: { value: 0 },
    playbackRate: { value: 1 },
    connect: () => {},
    disconnect: () => {},
    start: () => {},
    stop: () => {},
  });
  const context = {
    state: 'suspended',
    currentTime: 0,
    resume: async () => void (context.state = 'running'),
    decodeAudioData: decodeFake,
    createBufferSource: node,
    createGain: node,
    createOscillator: node,
  };
  vi.stubGlobal(
    'AudioContext',
    class {
      constructor() {
        return context;
      }
    },
  );
  let nextFrame = () => {};
  vi.stubGlobal('requestAnimationFrame', (callback: () => void) => ((nextFrame = callback), 1));
  vi.stubGlobal('cancelAnimationFrame', () => {});

  const drawImage = { painting: vi.fn(), 'result-painting': vi.fn() };
  const canvas = (draw: unknown) =>
    new Proxy({ drawImage: draw } as Record<string | symbol, unknown>, {
      get: (target, name) => target[name] ?? (() => {}),
    });
  const contexts: Record<string, unknown> = {
    painting: canvas(drawImage.painting),
    'result-painting': canvas(drawImage['result-painting']),
  };
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (
    this: HTMLCanvasElement,
  ) {
    return (contexts[this.id] ?? null) as never;
  });
  document.body.innerHTML = new DOMParser().parseFromString(html, 'text/html').body.innerHTML;

  const { teardown } = await import('./main');
  onTestFinished(teardown);
  await settle();

  return {
    images,
    drawImage,
    /** Plucks the nth big note (0 to 31) when it is due, the lead-in being 5.4 s. */
    hit(n: number) {
      const note = BIG[n]!;
      context.currentTime = (5400 + note.timeMs) / 1000;
      const key = 'sdfjkl'[note.string - 1]!;
      document.body.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
    },
    end() {
      context.currentTime = 49;
      nextFrame();
    },
  };
}

/** Opens the page and presses Play. */
async function startSong() {
  const page = await openPage();
  document.querySelector<HTMLButtonElement>('.play')!.click();
  await settle();
  return page;
}

describe('a link to the result', () => {
  it.each([28, 0])('shows the result for %i hits', async (hits) => {
    window.history.replaceState(null, '', `/?screen=result&hits=${hits}`);
    const page = await openPage();

    expect(document.querySelector<HTMLElement>('#result')!.hidden).toBe(false);
    expect(document.querySelector<HTMLElement>('main')!.hidden).toBe(true);
    expect(document.querySelector('#result .score')!.textContent).toBe(`${hits} of 32 notes`);
    // The first parts of the painting, each in its own place.
    const to = gridCells(600, 400);
    expect(page.drawImage['result-painting'].mock.calls.map((call) => call.slice(5, 7))).toEqual(
      to.slice(0, hits).map((cell) => [cell.x, cell.y]),
    );
    expect(document.querySelector('#result-painting')!.getAttribute('aria-label')).toBe(
      hits
        ? `Ink painting of a mountain pass, ${hits} of 32 parts painted`
        : 'An empty mountain pass, not yet painted',
    );
  });

  it('starts a fresh song with Play again', async () => {
    window.history.replaceState(null, '', '/?screen=result&hits=28');
    await openPage();

    document.querySelector<HTMLButtonElement>('.again')!.click();
    await settle();

    expect(document.querySelector<HTMLElement>('#result')!.hidden).toBe(true);
    expect(document.querySelector<HTMLElement>('main')!.hidden).toBe(false);
    expect(document.body.dataset.state).toBe('playing');
    expect(document.body.dataset.hits).toBe('0');
  });
});

it('draws the loaded mountain pass on the painting when a big note is hit', async () => {
  const song = await startSong();
  expect(song.drawImage.painting).not.toHaveBeenCalled();

  song.hit(0);

  expect(document.body.dataset.hits).toBe('1');
  expect(song.drawImage.painting.mock.calls).toEqual([
    [song.images[0], 0, 0, 192, 256, 0, 0, 75, 100],
  ]);
});

describe('the result painting', () => {
  it.each([
    ['nonconsecutive hits, the missed pieces left where they are', [1, 4, 17, 30]],
    ['no hits, the empty pass', []],
    ['all 32 hits, the whole mountain pass', BIG.map((_, n) => n)],
  ])('shows %s', async (_, hits) => {
    const song = await startSong();
    hits.forEach(song.hit);
    expect(song.drawImage['result-painting']).not.toHaveBeenCalled();

    song.end();

    // Each hit note's piece of the image, in its own place on the 600x400 sheet.
    const from = gridCells(1536, 1024);
    const to = gridCells(600, 400);
    expect(song.drawImage['result-painting'].mock.calls).toEqual(
      hits.map((n) => {
        const [a, b] = [from[n]!, to[n]!];
        return [song.images[0], a.x, a.y, a.w, a.h, b.x, b.y, b.w, b.h];
      }),
    );
    expect(document.querySelector('#result .score')!.textContent).toBe(`${hits.length} of 32 notes`);
    expect(document.querySelector('#result-painting')!.getAttribute('aria-label')).toBe(
      hits.length
        ? `Ink painting of a mountain pass, ${hits.length} of 32 parts painted`
        : 'An empty mountain pass, not yet painted',
    );
  });
});
