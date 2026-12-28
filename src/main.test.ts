// @vitest-environment jsdom
/** The page as main.ts wires it: hits in the song paint the loaded image, during and after it. */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { decodeFake, stubFetch } from './fake-sounds';
import { BIG_RADIUS, SMALL_RADIUS, fallingNotes } from './notes';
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
  for (const name of ['state', 'audio', 'hits', 'strokes', 'frozen']) delete document.body.dataset[name];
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
  const requestFrame = vi.fn((callback: () => void) => ((nextFrame = callback), 1));
  vi.stubGlobal('requestAnimationFrame', requestFrame);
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
  // The canvas of the falling notes, which has no id.
  const arc = vi.fn();
  contexts.notes = new Proxy({ arc } as Record<string | symbol, unknown>, {
    get: (target, name) => target[name] ?? (() => {}),
  });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (
    this: HTMLCanvasElement,
  ) {
    return (contexts[this.id || this.className] ?? null) as never;
  });
  document.body.innerHTML = new DOMParser().parseFromString(html, 'text/html').body.innerHTML;

  const { teardown } = await import('./main');
  onTestFinished(teardown);
  await settle();

  return {
    images,
    drawImage,
    arc,
    requestFrame,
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

describe('a link to a frozen moment', () => {
  /** Lays the page out: six strings 100 wide, their bridges 300 down. jsdom has no layout. */
  function layOut() {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      const string = this.closest('.s');
      const index = string ? [...string.parentElement!.querySelectorAll('.s')].indexOf(string) : 0;
      return {
        left: index * 100,
        width: string ? 100 : 600,
        top: this.className === 'bridge' ? 300 : 0,
        height: 320,
      } as DOMRect;
    });
  }

  /** Where the notes of 12.5 s belong on that layout. */
  const circles = () =>
    fallingNotes(12500, new Set(), 0).map(({ note, y }) => {
      const radius = note.size === 'big' ? BIG_RADIUS : SMALL_RADIUS;
      const top = BIG_RADIUS + 1;
      return [(note.string - 1) * 100 + 50, top + y * (300 - top), radius, 0, Math.PI * 2];
    });

  async function openFrozen() {
    window.history.replaceState(null, '', '/?at=12.5&freeze=1');
    layOut();
    return openPage();
  }

  it('draws the notes of that second, standing still without a Play button', async () => {
    const page = await openFrozen();

    expect(circles().length).toBeGreaterThan(0);
    expect(page.arc.mock.calls).toEqual(circles());
    expect(document.body.dataset.frozen).toBe('12.5');
    expect(document.body.dataset.state).toBeUndefined();
    expect(document.querySelector<HTMLButtonElement>('.play')!.hidden).toBe(true);
    expect(document.querySelector<HTMLElement>('main')!.hidden).toBe(false);
    expect(page.requestFrame).not.toHaveBeenCalled();
  });

  it('keeps the strings still: a pluck does nothing', async () => {
    const page = await openFrozen();

    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 's', bubbles: true }));

    expect(document.querySelectorAll('.s')).toHaveLength(6);
    expect(document.querySelector('.s.on')).toBeNull();
    expect(document.querySelector<HTMLElement>('#strings')!.inert).toBe(true);
    expect(page.requestFrame).not.toHaveBeenCalled();
  });

  it('draws the same notes again when the window changes', async () => {
    const page = await openFrozen();
    page.arc.mockClear();

    window.dispatchEvent(new Event('resize'));

    expect(page.arc.mock.calls).toEqual(circles());
    expect(page.requestFrame).not.toHaveBeenCalled();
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
