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
async function openPage({ imageFails = false, soundBlocked = false } = {}) {
  const images: unknown[] = [];
  vi.stubGlobal(
    'Image',
    class {
      width = 1536;
      height = 1024;
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      constructor() {
        images.push(this);
      }
      set src(_: string) {
        queueMicrotask(() => (imageFails ? this.onerror! : this.onload!)());
      }
    },
  );
  stubFetch();
  const starts = vi.fn();
  const node = () => ({
    gain: { value: 1, setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} },
    frequency: { value: 0 },
    playbackRate: { value: 1 },
    connect: () => {},
    disconnect: () => {},
    start: starts,
    stop: () => {},
  });
  const context = {
    state: 'suspended',
    currentTime: 0,
    resume: async () => {
      if (soundBlocked) throw new Error('not allowed without a press');
      context.state = 'running';
    },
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
    /** Every sound started. */
    starts,
    /** Draws a frame with the audio clock at `ms`. */
    frameAt(ms: number) {
      context.currentTime = ms / 1000;
      nextFrame();
    },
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

describe('a link to a song that plays itself', () => {
  const result = () => document.querySelector<HTMLElement>('#result')!;
  const score = () => document.querySelector('#result .score')!.textContent;

  async function openAuto(options?: Parameters<typeof openPage>[0]) {
    window.history.replaceState(null, '', '/?auto=1');
    return openPage(options);
  }

  it('plucks every big note when it is due and ends on 32 of 32 notes', async () => {
    const page = await openAuto();
    expect(document.body.dataset.state).toBe('playing');
    expect(document.querySelector('.sub')!.textContent).toBe('The song plays itself.');

    let swung = false;
    // A frame each 100 ms, 1 ms after it so that rounding cannot make a note early.
    for (let ms = 0; ms < 48600; ms += 100) {
      page.frameAt(ms + 1);
      const due = BIG.filter((note) => 5400 + note.timeMs <= ms).length;
      expect(document.body.dataset.hits, `at ${ms} ms`).toBe(String(due));
      if (!swung && due === 1) {
        const string = document.querySelectorAll('.s')[BIG[0]!.string - 1]!;
        expect(string.classList).toContain('swing');
        swung = true;
      }
    }
    expect(swung).toBe(true);
    expect(document.body.dataset.hits).toBe('32');
    expect(result().hidden).toBe(true);
    // All 60 notes sounded, besides the drums.
    expect(page.starts.mock.calls.length).toBeGreaterThanOrEqual(NOTES.length);

    page.frameAt(49000);

    expect(result().hidden).toBe(false);
    expect(score()).toBe('32 of 32 notes');
    expect(page.drawImage['result-painting']).toHaveBeenCalledTimes(32);
    expect(document.querySelector('#result-painting')!.getAttribute('aria-label')).toBe(
      'Ink painting of a mountain pass, 32 of 32 parts painted',
    );
  });

  it('leaves no note out, and lets no pile of sounds out, after a late frame', async () => {
    const page = await openAuto();
    page.starts.mockClear(); // the drums, scheduled at the start

    page.end();

    expect(score()).toBe('32 of 32 notes');
    expect(page.drawImage['result-painting']).toHaveBeenCalledTimes(32);
    expect(page.starts).not.toHaveBeenCalled();
  });

  it('plays itself silently when the browser keeps sound off', async () => {
    let now = 0;
    vi.spyOn(performance, 'now').mockImplementation(() => now);
    const page = await openAuto({ soundBlocked: true });
    expect(document.querySelector('.msg')!.textContent).toBe(
      'Playing without sound. Watch the strings and the painting.',
    );

    now = 49000;
    page.frameAt(0);

    expect(score()).toBe('32 of 32 notes');
    expect(page.starts).not.toHaveBeenCalled();
  });

  it('leaves Play again to the player', async () => {
    const page = await openAuto();
    page.end();

    document.querySelector<HTMLButtonElement>('.again')!.click();
    await settle();
    page.frameAt(49000 + 10000);

    expect(document.querySelector('.sub')!.textContent).toBe('Pluck each big note at its bridge.');
    expect(document.body.dataset.hits).toBe('0');
  });

  it('does not start when the image fails to load', async () => {
    const page = await openAuto({ imageFails: true });

    expect(document.querySelector<HTMLButtonElement>('.play')!.disabled).toBe(true);
    expect(score()).toBe('');
    expect(result().hidden).toBe(true);
    expect(document.body.dataset.state).toBeUndefined();
    expect(page.requestFrame).not.toHaveBeenCalled();
  });

  it('shows the result instead when the link also asks for it', async () => {
    window.history.replaceState(null, '', '/?auto=1&screen=result&hits=28');
    const page = await openPage();

    expect(score()).toBe('28 of 32 notes');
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

it('paints Doraji by its own chart, from the first stroke to the result', async () => {
  const page = await openPage();
  document.querySelector<HTMLInputElement>('input[value="doraji"]')!.click();
  document.querySelector<HTMLButtonElement>('.play')!.click();
  await settle();
  // Doraji's second big note, at 0.9 s on string 5, paints the second part.
  page.frameAt(5400 + 900);
  document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', bubbles: true }));
  expect(page.drawImage.painting.mock.calls.map((call) => call.slice(5, 7))).toEqual([[75, 0]]);

  page.end();

  expect(document.querySelector('#result .score')!.textContent).toBe('1 of 32 notes');
  expect(page.drawImage['result-painting'].mock.calls.map((call) => call.slice(5, 7))).toEqual([[75, 0]]);
});

it('offers no choice of song on a frozen moment, which stays Arirang', async () => {
  window.history.replaceState(null, '', '/?at=12.5&freeze=1');
  await openPage();
  expect(document.querySelector<HTMLFieldSetElement>('.songs')!.disabled).toBe(true);
  expect(document.querySelector<HTMLInputElement>('input[name="song"]:checked')!.value).toBe('arirang');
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
