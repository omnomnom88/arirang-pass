// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { START_TIMEOUT_MS, createAudio, type Audio } from './audio';
import { drumsBetween, leadInDrumHits, type DrumHit } from './drums';
import { decodeFake, stubFetch } from './fake-sounds';
import { setUpInstrument } from './instrument';
import { setUpLoading } from './loading';
import { BIG_RADIUS, SMALL_RADIUS } from './notes';
import { setUpPlay } from './play';
import { NOTES, noteLengthThirds } from './song';

const html = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8');
const NOTE = 'Sound will turn on when you press Play';

/**
 * Loads the page and sets it up, as main.ts does, with an AudioContext whose resume() answers as
 * given. The song loop and the listeners are removed when the test finishes.
 */
async function openPage(resumeResult: () => Promise<void>) {
  const resume = vi.fn(resumeResult);
  stubFetch();
  vi.stubGlobal(
    'AudioContext',
    class {
      state = 'suspended';
      resume = resume;
      decodeAudioData = decodeFake;
    },
  );
  const page = new DOMParser().parseFromString(html, 'text/html');
  document.body.innerHTML = page.body.innerHTML;

  let audio: Audio | undefined;
  const getAudio = () => (audio ??= createAudio());
  const button = document.querySelector<HTMLButtonElement>('.play')!;
  const play = setUpPlay(button, getAudio);
  onTestFinished(play.dispose);
  onTestFinished(setUpInstrument(document.querySelector<HTMLElement>('#strings')!, getAudio, play.pluck));
  await setUpLoading(button, getAudio());
  return { resume, play: button };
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

describe('the song', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    delete document.body.dataset.state;
    delete document.body.dataset.audio;
    delete document.body.dataset.hits;
    delete document.body.dataset.strokes;
    document.body.innerHTML = '';
  });

  interface Arc {
    x: number;
    y: number;
    radius: number;
    fill: string;
  }

  /** The page with a fake audio output, a fake clock and frames run by hand. */
  async function setUp({ sound = true, latency = 0 } = {}) {
    const page = new DOMParser().parseFromString(html, 'text/html');
    document.body.innerHTML = page.body.innerHTML;

    // A canvas that remembers the notes of the last frame.
    let arcs: Arc[] = [];
    const context = {
      fillStyle: '',
      setTransform: () => {},
      clearRect: () => void (arcs = []),
      beginPath: () => {},
      arc: (x: number, y: number, radius: number) => void arcs.push({ x, y, radius, fill: '' }),
      fill: () => void (arcs.at(-1)!.fill = context.fillStyle),
      stroke: () => {},
    };
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context as never);
    // jsdom measures nothing: string n is 100 px wide from (n - 1) * 100, its bridge at 500.
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      const string = this.closest('.s');
      const left = string ? [...string.parentElement!.querySelectorAll('.s')].indexOf(string) * 100 : 0;
      const top = this.classList.contains('bridge') ? 500 : this.classList.contains('s') ? 20 : 0;
      return { left, top, width: string ? 100 : 600, height: string ? 500 : 600 } as DOMRect;
    });

    let time = 1000; // both clocks
    let running = false;
    let drift = 0; // how far the audio clock moves on after each reading
    const pending = new Map<number, () => void>();
    let ids = 0;
    const pluck = vi.fn();
    // Every drum hit given to the audio output, at its audio-clock time in ms.
    const drums: { at: number; hit: DrumHit; cancelled: boolean }[] = [];
    const scheduleDrums = vi.fn((hits: readonly DrumHit[], startSeconds: number) => {
      if (!running) return () => {};
      const added = hits.map((hit) => ({ at: startSeconds * 1000 + hit.timeMs, hit, cancelled: false }));
      drums.push(...added);
      // What has sounded by then stays heard; the rest never does.
      return () => added.forEach((drum) => (drum.cancelled ||= drum.at >= time + 5000 - 0.001));
    });
    const audio: Audio = {
      scheduleDrums,
      available: true,
      loadAssets: async () => true,
      unlock: () => {},
      start: async () => (running = sound),
      pluck,
      // A silent context is there, but suspended: its clock does not run.
      clockMs: () => {
        if (!running) return null;
        const now = time + 5000;
        time += drift;
        return now;
      },
      latencyMs: () => latency,
    };
    const frames = {
      now: () => (sound ? 0 : time), // with sound, only the audio clock may count
      request: (callback: () => void) => (pending.set(++ids, callback), ids),
      cancel: (id: number) => void pending.delete(id),
    };

    const button = document.querySelector<HTMLButtonElement>('.play')!;
    const play = setUpPlay(button, () => audio, frames);
    const box = document.querySelector<HTMLElement>('#strings')!;
    onTestFinished(setUpInstrument(box, () => audio, play.pluck));
    onTestFinished(play.dispose);
    await setUpLoading(button, audio);

    let started = 0;
    const frame = () => {
      const callbacks = [...pending.values()];
      pending.clear();
      callbacks.forEach((callback) => callback());
    };
    return {
      button,
      box,
      pluck,
      pending,
      play,
      scheduleDrums,
      /** Stops or restarts the audio clock. */
      setRunning: (value: boolean) => void (running = value),
      /** Makes the audio clock move on by `ms` after each reading, as a real one does meanwhile. */
      setDrift: (ms: number) => void (drift = ms),
      /** The drums that sound or will, as [ms after the last start, hit time in the pattern]. */
      drums: () =>
        drums
          .filter((drum) => !drum.cancelled)
          .map((drum) => [Math.round(drum.at - 5000 - started), drum.hit.timeMs] as const)
          .sort((a, b) => a[0] - b[0]),
      arcs: () => arcs,
      async start() {
        started = time; // the clock's first sample, the run's origin
        button.click();
        await settle();
      },
      /** Moves the clocks to `elapsed` ms after Play started and runs a frame. */
      at(elapsed: number) {
        time = started + elapsed;
        frame();
      },
      press: (key: string) => document.body.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true })),
      hits: () => document.body.dataset.hits,
    };
  }

  /** Elapsed time at which a note is due. */
  const due = (timeMs: number) => 5400 + timeMs;
  const bigOnString3 = NOTES.find((note) => note.size === 'big' && note.string === 3)!;

  it.each([true, false])('brings the first note from the top to the line (sound: %s)', async (sound) => {
    const game = await setUp({ sound });
    await game.start();
    expect(game.arcs()).toEqual([]);
    game.at(1799);
    expect(game.arcs()).toEqual([]);
    game.at(1800);
    expect(game.arcs()).toEqual([{ x: 50, y: 20, radius: BIG_RADIUS, fill: '#1b1d1f' }]);
    game.at(5400);
    expect(game.arcs()[0]).toMatchObject({ x: 50, y: 500, radius: BIG_RADIUS });
    // The small note after it is pale, on string 2.
    expect(game.arcs()).toContainEqual(expect.objectContaining({ x: 150, radius: SMALL_RADIUS, fill: '#eaeee8' }));
  });

  it('scores F near a big note on string 3, with the latency offset, and sounds it once', async () => {
    const game = await setUp({ latency: 150 });
    await game.start();
    expect(game.hits()).toBe('0');

    // 370 ms after the note: 220 ms once the latency is taken off.
    game.at(due(bigOnString3.timeMs) + 370);
    game.pluck.mockClear();
    game.press('f');

    expect(game.hits()).toBe('1');
    expect(game.pluck.mock.calls).toEqual([[2, { vibrato: true }]]);
    const string = game.box.querySelectorAll('.s')[2]!;
    expect([...string.classList]).toEqual(expect.arrayContaining(['on', 'swing']));
    expect(document.querySelector('.msg')!.textContent).toBe('Good · G4');

    game.press('f');
    expect(game.hits()).toBe('1');
    expect(game.pluck.mock.calls).toEqual([[2, { vibrato: true }], [2, { muted: true }]]);
  });

  it('asks for vibrato on each note of length 5+, hit or ornament, and on no other', async () => {
    const game = await setUp();
    await game.start();
    // Every big note is hit on time, so every small note sounds as its ornament.
    for (let t = 0; t <= NOTES.at(-1)!.timeMs; t += 100) {
      game.at(due(t));
      const note = NOTES.find((candidate) => candidate.timeMs === t);
      if (note?.size === 'big') game.press('sdfjkl'[note.string - 1]!);
    }

    expect(game.pluck.mock.calls).toEqual(
      NOTES.map((note, i) => [note.string - 1, { vibrato: noteLengthThirds(i) >= 5 }]),
    );
    // The first hit is long; the ornament after it is short.
    expect(game.pluck.mock.calls.slice(0, 2)).toEqual([
      [0, { vibrato: true }],
      [1, { vibrato: false }],
    ]);
  });

  it.each(['key', 'pointer', 'focused button'])('judges a %s pluck with one sound', async (input) => {
    const game = await setUp();
    await game.start();
    const string = game.box.querySelectorAll<HTMLButtonElement>('.s')[0]!;
    const act = () => {
      if (input === 'key') game.press('s');
      else if (input === 'pointer') string.dispatchEvent(new MouseEvent('pointerdown', { button: 0, cancelable: true }));
      else string.click();
    };

    act(); // too early
    expect(game.pluck.mock.calls).toEqual([[0, { muted: true }]]);
    expect(game.hits()).toBe('0');

    game.pluck.mockClear();
    game.at(due(0));
    act();
    expect(game.pluck.mock.calls).toEqual([[0, { vibrato: true }]]);
    expect(game.hits()).toBe('1');
    expect(game.arcs().some((arc) => arc.x === 50 && arc.radius === BIG_RADIUS && arc.y === 500)).toBe(false);
  });

  it('sounds nothing for missed notes, and each small note once after a hit', async () => {
    const game = await setUp();
    await game.start();
    game.at(due(0));
    game.press('s'); // hits NOTES[0]; NOTES[2] is missed
    game.pluck.mockClear();

    for (let t = 0; t <= 2700; t += 50) {
      game.at(due(t));
      game.at(due(t));
    }
    // Only NOTES[1], the ornament of the hit note.
    expect(game.pluck.mock.calls).toEqual([[1, { vibrato: false }]]);

    // The game goes on.
    game.at(due(bigOnString3.timeMs));
    game.press('f');
    expect(game.hits()).toBe('2');
  });

  const pauseButton = () => document.querySelector<HTMLButtonElement>('.pause')!;
  const escape = (repeat = false) =>
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', repeat, bubbles: true }));

  it.each([
    ['Escape', true],
    ['Escape', false],
    ['the button', true],
    ['the button', false],
  ] as const)('pauses and resumes by %s, returning by itself after one bar (sound: %s)', async (by, sound) => {
    const game = await setUp({ sound });
    const act = () => (by === 'Escape' ? void escape() : pauseButton().click());
    expect(pauseButton()).toBeNull();
    await game.start();
    expect(pauseButton().textContent).toBe('Pause');
    expect(pauseButton().hidden).toBe(false);

    game.at(due(0) - 100);
    const held = game.arcs();
    act();
    expect(state()).toEqual({ state: 'paused', audio: String(sound) });
    expect(pauseButton().textContent).toBe('Resume');

    // A long wait moves nothing.
    game.at(due(0) + 60_000);
    expect(game.arcs()).toEqual(held);
    expect(document.body.dataset.state).toBe('paused');

    act();
    expect(document.body.dataset.state).toBe('resuming');
    game.at(due(0) + 61_000);
    act(); // neither restarts the bar nor pauses it
    expect(document.body.dataset.state).toBe('resuming');
    game.at(due(0) + 62_699);
    expect(document.body.dataset.state).toBe('resuming');
    expect(game.arcs()).toEqual(held);

    game.at(due(0) + 62_700);
    expect(document.body.dataset.state).toBe('playing');
    expect(pauseButton().textContent).toBe('Pause');
    expect(game.arcs()).toEqual(held);

    // The first note is still 100 ms away: the song carries on from where it was.
    game.at(due(0) + 62_800);
    game.press('s');
    expect(game.hits()).toBe('1');
    expect(document.querySelector('.msg')!.textContent).toBe('Great · D4');
  });

  it('keeps the position over a second pause, and ends the run that much later', async () => {
    const game = await setUp();
    await game.start();
    game.at(10_000);
    escape();
    escape();
    game.at(12_700); // playing again at 10 000 of the run
    game.at(13_700);
    escape();
    game.at(20_000);
    escape();
    game.at(22_700); // playing again at 11 000 of the run

    game.at(22_700 + 48_600 - 11_000 - 1);
    expect(document.body.dataset.state).toBe('playing');
    game.at(22_700 + 48_600 - 11_000);
    expect(document.body.dataset.state).toBeUndefined();
    expect(pauseButton()).toBeNull();
    escape();
    expect(document.body.dataset.state).toBeUndefined();

    await game.start();
    expect(document.querySelectorAll('.pause')).toHaveLength(1);
    escape();
    expect(document.body.dataset.state).toBe('paused');
  });

  it('ignores a repeated Escape, and a held Enter on the button', async () => {
    const game = await setUp();
    await game.start();
    escape();
    escape(true);
    escape(true);
    expect(document.body.dataset.state).toBe('paused');
    const held = new KeyboardEvent('keydown', { key: 'Enter', repeat: true, cancelable: true });
    pauseButton().dispatchEvent(held);
    expect(held.defaultPrevented).toBe(true);
  });

  it.each([false, true])('sounds plucks freely without scoring them while held (resuming: %s)', async (resuming) => {
    const game = await setUp();
    await game.start();
    game.at(due(0));
    escape();
    if (resuming) escape();
    game.pluck.mockClear();
    game.press('s');
    expect(game.pluck.mock.calls).toEqual([[0]]);
    expect(game.hits()).toBe('0');
  });

  it('publishes which strokes the hit big notes have painted, until the song ends', async () => {
    const strokes = () => document.body.dataset.strokes;
    const none = '0'.repeat(32);
    const second = `01${'0'.repeat(30)}`;
    const secondBig = NOTES.filter((note) => note.size === 'big')[1]!;
    const game = await setUp();
    expect(strokes()).toBeUndefined();
    await game.start();
    expect(strokes()).toBe(none);

    game.press('s'); // too early: a miss
    expect(strokes()).toBe(none);

    game.at(due(secondBig.timeMs));
    game.press('sdfjkl'[secondBig.string - 1]!);
    expect(strokes()).toBe(second);

    game.press('sdfjkl'[secondBig.string - 1]!); // already hit: a miss
    expect(strokes()).toBe(second);

    game.at(48_600);
    expect(strokes()).toBeUndefined();

    await game.start();
    expect(strokes()).toBe(none);
  });

  /** What should be heard of the pattern's hits in [from, to), the first at `from` due at `at`. */
  const heard = (from: number, to: number, at = from) =>
    drumsBetween(from, to).map((hit) => [at + hit.timeMs - from, hit.timeMs] as const);

  it('schedules the two lead-in bars and the whole song once, on the clock the notes follow', async () => {
    const game = await setUp();
    await game.start();
    expect(game.drums()).toEqual(heard(0, 48_600));
    expect(game.drums().slice(0, heard(0, 5400).length)).toEqual(leadInDrumHits().map((h) => [h.timeMs, h.timeMs]));
    expect(game.drums().at(-1)![0]).toBeLessThan(48_600);

    for (let t = 0; t <= 48_600; t += 700) game.at(t);
    game.at(48_600);
    expect(game.scheduleDrums).toHaveBeenCalledOnce();
    // The last drums are left to ring out.
    expect(game.drums()).toEqual(heard(0, 48_600));
  });

  it.each([
    ['the lead-in', 1000],
    ['the lead-in, on a hit', 900],
    ['the song', 10_000],
    ['the song, on a hit', 8100],
  ])('silences the drums on a pause in %s, and resumes with one bar first', async (_, pausedAt) => {
    const game = await setUp();
    await game.start();
    game.at(pausedAt);
    escape();
    // A hit due at the very moment of the pause is not played yet.
    expect(game.drums()).toEqual(heard(0, pausedAt));

    game.at(60_000);
    expect(game.drums()).toEqual(heard(0, pausedAt));
    escape();
    const expected = [
      ...heard(0, pausedAt),
      ...heard(0, 2700, 60_000),
      ...heard(pausedAt, 48_600, 62_700),
    ];
    expect(game.drums()).toEqual(expected);
    game.at(62_700);
    game.at(63_000);
    expect(game.drums()).toEqual(expected);
  });

  it('keeps notes and drums aligned over repeated pauses and a late frame', async () => {
    const game = await setUp();
    await game.start();
    game.at(5000);
    escape();
    game.at(6000);
    escape();
    game.at(9100); // 400 ms after the bar ended at 8700: the run is at 5400, where the song starts
    expect(document.body.dataset.state).toBe('playing');
    expect(game.arcs()[0]).toMatchObject({ y: 500, radius: BIG_RADIUS });
    // The drums of bar 2 are due at that very moment.
    expect(game.drums()).toContainEqual([9100, 5400]);

    game.at(10_000); // the run is at 6300
    escape();
    game.at(20_000);
    escape();
    game.at(22_700); // the run is at 6300 again
    expect(game.drums().filter(([at]) => at >= 20_000)).toEqual([
      ...heard(0, 2700, 20_000),
      ...heard(6300, 48_600, 22_700),
    ]);
    game.at(22_700 + 48_600 - 6300 - 1);
    expect(document.body.dataset.state).toBe('playing');
    game.at(22_700 + 48_600 - 6300);
    expect(document.body.dataset.state).toBeUndefined();
  });

  it('keeps the opening hits, on the notes clock, when the audio clock moves during Play', async () => {
    const game = await setUp();
    game.setDrift(3);
    await game.start();
    game.setDrift(0);
    expect(game.drums()).toEqual(heard(0, 48_600));
    expect(game.drums().filter(([at]) => at === 0)).toHaveLength(3); // deong, buk and jing
    game.at(due(0));
    expect(game.arcs()[0]).toMatchObject({ y: 500, radius: BIG_RADIUS });
    expect(game.drums()).toEqual(heard(0, 48_600));
  });

  it('keeps the resume bar whole, and the song on it, when the audio clock moves meanwhile', async () => {
    const game = await setUp();
    await game.start();
    game.at(5000);
    escape();
    game.at(6000);
    game.setDrift(3);
    escape();
    const expected = [...heard(0, 5000), ...heard(0, 2700, 6000), ...heard(5000, 48_600, 8700)];
    expect(game.drums()).toEqual(expected);

    game.at(9100); // the bar ended at 8700, so the song starts now
    game.setDrift(0);
    expect(document.body.dataset.state).toBe('playing');
    game.at(9100);
    expect(game.arcs()[0]).toMatchObject({ y: 500, radius: BIG_RADIUS });
    expect(game.drums()).toEqual(expected);
  });

  it('silences the drums when disposed', async () => {
    const game = await setUp();
    await game.start();
    game.at(1000);
    game.play.dispose();
    expect(game.drums()).toEqual(heard(0, 1000));
  });

  it('silences what still rings from the last run when Play is pressed again', async () => {
    const game = await setUp();
    const cancel = vi.fn();
    game.scheduleDrums.mockImplementationOnce(() => cancel);
    await game.start();
    game.at(48_600);
    expect(cancel).not.toHaveBeenCalled();
    await game.start();
    expect(cancel).toHaveBeenCalledOnce();
  });

  it('drops the drums while the audio clock stands still and reschedules them when it runs', async () => {
    const game = await setUp();
    await game.start();
    game.at(1000);
    game.setRunning(false);
    game.at(1000);
    expect(game.drums()).toEqual(heard(0, 1000));
    game.at(3000); // the song went on by the other clock
    game.setRunning(true);
    game.at(3000);
    // The other clock stands still in this test, so the run is still at 1000.
    expect(game.drums()).toEqual([...heard(0, 1000), ...heard(1000, 48_600, 3000)]);
  });

  it('schedules no drums in a silent run, through pause and resume', async () => {
    const game = await setUp({ sound: false });
    await game.start();
    escape();
    escape();
    game.at(2700);
    expect(document.body.dataset.state).toBe('playing');
    expect(game.scheduleDrums).not.toHaveBeenCalled();
  });

  it('runs the whole lead-in and song, stops, and starts afresh', async () => {
    const game = await setUp();
    await game.start();
    game.at(due(0));
    game.press('s');
    game.at(48_599);
    expect(document.body.dataset.state).toBe('playing');
    expect(game.pending.size).toBe(1);

    game.pluck.mockClear();
    game.at(48_600);
    expect(game.pending.size).toBe(0);
    expect(document.body.dataset.state).toBeUndefined();
    expect(game.button.hidden).toBe(false);
    expect(document.querySelector('.notes')).toBeNull();
    expect(game.pluck).not.toHaveBeenCalled();
    game.press('s'); // trying the strings again
    expect(game.pluck.mock.calls).toEqual([[0]]);

    await game.start();
    game.button.click();
    await settle();
    expect(game.hits()).toBe('0');
    expect(game.pending.size).toBe(1);
    expect(document.querySelectorAll('.notes')).toHaveLength(1);

    game.pluck.mockClear();
    game.at(due(1500)); // NOTES[1] is due, and its big note was hit only in the first run
    expect(game.pluck).not.toHaveBeenCalled();
    game.at(due(1800));
    game.press('s'); // NOTES[2], on string 1
    expect(game.pluck.mock.calls).toEqual([[0, { vibrato: false }]]);
    expect(game.hits()).toBe('1');
  });
});

describe('Play', () => {
  beforeEach(() => {
    // jsdom has no canvas drawing.
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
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
    // Registered before the page's cleanup, so it runs after it: the fake frame is cancelled first.
    onTestFinished(() => void vi.useRealTimers());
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
