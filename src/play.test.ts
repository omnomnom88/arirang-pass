// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { START_TIMEOUT_MS, createAudio, type Audio, type ScheduledDrum } from './audio';
import { drumHits, drumsBetween, hitSounds, type DrumHit } from './drums';
import { decodeFake, stubFetch } from './fake-sounds';
import { RUN_MS } from './game';
import { setUpInstrument } from './instrument';
import { setUpLoading } from './loading';
import { BIG_RADIUS, SMALL_RADIUS } from './notes';
import { setUpPlay } from './play';
import { ARIRANG, DORAJI, NOTES, noteLengthThirds, type Song } from './song';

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
  async function setUp({ sound = true, latency = 0, startAfter = Promise.resolve() } = {}) {
    // What is scheduled and not cancelled, and the order of the calls.
    let drums: ScheduledDrum[] = [];
    const scheduleDrums = vi.fn((more: readonly ScheduledDrum[]) => void drums.push(...more));
    const cancelDrums = vi.fn(() => void (drums = []));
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
    const pending = new Map<number, () => void>();
    let ids = 0;
    const pluck = vi.fn();
    const audio: Audio = {
      available: true,
      loadAssets: async () => true,
      unlock: () => {},
      start: async () => {
        await startAfter;
        return (running = sound);
      },
      pluck,
      scheduleDrums,
      cancelDrums,
      // A silent context is there, but suspended: its clock does not run.
      clockMs: () => (running ? time + 5000 : null),
      latencyMs: () => latency,
    };
    const frames = {
      now: () => (sound ? 0 : time), // with sound, only the audio clock may count
      request: (callback: () => void) => (pending.set(++ids, callback), ids),
      cancel: (id: number) => void pending.delete(id),
    };

    const button = document.querySelector<HTMLButtonElement>('.play')!;
    const paint = vi.fn<(hit: ReadonlySet<number>) => void>();
    const paintResult = vi.fn<(hit: ReadonlySet<number>) => void>();
    const play = setUpPlay(button, () => audio, frames, paint, paintResult);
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
      paint,
      paintResult,
      pluck,
      pending,
      scheduleDrums,
      cancelDrums,
      drums: () => drums,
      /** The audio clock at `elapsed` ms after Play started. */
      audioMs: (elapsed: number) => started + elapsed + 5000,
      arcs: () => arcs,
      async start(by: HTMLElement = button) {
        by.click();
        await settle();
        started = time;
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

  /** The sounds of `hits`, with their times counted from `originMs` on the audio clock. */
  const soundsAt = (hits: DrumHit[], originMs: number) =>
    hits.flatMap(hitSounds).map(({ sound, timeMs }) => ({ sound, atMs: originMs + timeMs }));

  it('schedules the drums of the lead-in and the song when the run starts', async () => {
    const game = await setUp();
    await game.start();
    expect(game.drums()).toEqual(soundsAt(drumsBetween(0, RUN_MS), game.audioMs(0)));
    // Frames add none.
    game.at(10_000);
    expect(game.scheduleDrums).toHaveBeenCalledOnce();
  });

  it.each([2000, 10_000])('cancels the drums on pause and plays one bar on resume (at %s ms)', async (at) => {
    const game = await setUp();
    await game.start();
    game.at(at);
    escape();
    expect(game.cancelDrums).toHaveBeenCalledOnce();
    expect(game.drums()).toEqual([]);

    game.at(20_000);
    escape();
    const bar = soundsAt(drumHits(0), game.audioMs(20_000));
    const rest = soundsAt(drumsBetween(at, RUN_MS), game.audioMs(22_700) - at);
    expect(game.drums()).toEqual([...bar, ...rest]);
    expect(rest.every(({ atMs }) => atMs >= game.audioMs(22_700))).toBe(true);

    // The song carries on in time: nothing is scheduled again, and the bar's tails ring on.
    game.at(22_710);
    expect(document.body.dataset.state).toBe('playing');
    expect(game.cancelDrums).toHaveBeenCalledOnce();
    expect(game.drums()).toEqual([...bar, ...rest]);
  });

  it('moves the drums with the song when a late frame ends the resume bar', async () => {
    const game = await setUp();
    await game.start();
    game.at(10_000);
    escape();
    escape();
    game.at(30_000);
    expect(document.body.dataset.state).toBe('playing');
    expect(game.drums()).toEqual(soundsAt(drumsBetween(10_000, RUN_MS), game.audioMs(30_000) - 10_000));
  });

  it('schedules no drums when sound could not start', async () => {
    const game = await setUp({ sound: false });
    await game.start();
    game.at(10_000);
    escape();
    escape();
    game.at(12_700);
    expect(document.body.dataset.state).toBe('playing');
    expect(game.scheduleDrums).not.toHaveBeenCalled();
  });

  it('cancels pending drums when the song ends', async () => {
    const game = await setUp();
    await game.start();
    game.at(48_599);
    expect(game.cancelDrums).not.toHaveBeenCalled();
    game.at(48_600);
    expect(game.cancelDrums).toHaveBeenCalledOnce();
    expect(game.drums()).toEqual([]);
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
    expect(result().hidden).toBe(false);
    expect(document.querySelector('.notes')).toBeNull();
    expect(game.pluck).not.toHaveBeenCalled();
    game.press('s'); // no run: the string just sounds
    expect(game.pluck.mock.calls).toEqual([[0]]);

    await game.start(again());
    again().click();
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

  const result = () => document.querySelector<HTMLElement>('#result')!;
  const again = () => result().querySelector<HTMLButtonElement>('button')!;
  const score = () => result().querySelector('.score')!.textContent;
  const hidden = (selector: string) => document.querySelector(selector)!.closest('[hidden]') !== null;
  const BIG = NOTES.flatMap((note, index) => (note.size === 'big' ? [{ ...note, index }] : []));

  /** Plays a run to its end, hitting the big notes numbered in `hits` (0 to 31). */
  async function finishRun(game: Awaited<ReturnType<typeof setUp>>, hits: number[]) {
    await game.start();
    for (const n of hits) {
      game.at(due(BIG[n]!.timeMs));
      game.press('sdfjkl'[BIG[n]!.string - 1]!);
    }
    game.at(RUN_MS);
  }

  const all = BIG.map((_, n) => n);

  it('shows the result in place of the game after a run with 28 hits', async () => {
    const game = await setUp();
    expect(result().hidden).toBe(true);
    await finishRun(game, all.filter((n) => ![0, 7, 20, 31].includes(n)));

    expect(result().hidden).toBe(false);
    expect(score()).toBe('28 of 32 notes');
    for (const selector of ['#strings', '.play', '.paint', '.msg', '.sub']) {
      expect(hidden(selector), selector).toBe(true);
    }
    expect(document.querySelector('.pause')).toBeNull();
    expect(result().querySelectorAll('button')).toHaveLength(1);
    expect(again().textContent).toBe('Play again');
    expect(document.activeElement).toBe(again());
  });

  it('shows 0 of 32 notes, with no error, after a run with no plucks', async () => {
    const errors = watchErrors();
    const consoleError = vi.spyOn(console, 'error');
    const game = await setUp();
    await game.start();
    for (let t = 0; t <= RUN_MS; t += 300) game.at(t);

    expect(result().hidden).toBe(false);
    expect(score()).toBe('0 of 32 notes');
    expect(game.paintResult.mock.calls).toEqual([[new Set(), NOTES]]);
    expect(errors).not.toHaveBeenCalled();
    expect(consoleError).not.toHaveBeenCalled();
  });

  it.each([
    ['nonconsecutive', [1, 4, 17, 30]],
    ['no', []],
    ['all 32', all],
  ])('paints the result for the final hit set: %s hits', async (_, hits) => {
    const game = await setUp();
    await finishRun(game, hits);

    expect(game.paintResult.mock.calls).toEqual([[new Set(hits.map((n) => BIG[n]!.index)), NOTES]]);
    expect(score()).toBe(`${hits.length} of 32 notes`);
  });

  it('starts a fresh run from Play again', async () => {
    const game = await setUp();
    await finishRun(game, [0, 2]);
    game.paint.mockClear();
    game.scheduleDrums.mockClear();

    again().click();
    await settle();

    expect(result().hidden).toBe(true);
    expect(document.body.dataset.state).toBe('playing');
    expect(document.body.dataset.hits).toBe('0');
    expect(document.body.dataset.strokes).toBe('0'.repeat(32));
    expect(game.paint.mock.calls).toEqual([[new Set(), NOTES]]);
    expect(game.scheduleDrums).toHaveBeenCalledOnce();
    expect(game.pending.size).toBe(1);
    for (const selector of ['#strings', '.paint', '.msg', '.sub', '.pause']) {
      expect(hidden(selector), selector).toBe(false);
    }
    expect(game.button.hidden).toBe(true);
    expect(document.querySelector('.sub')!.textContent).toBe('Pluck each big note at its bridge.');
  });

  it('ignores a held Enter on Play again', async () => {
    const game = await setUp();
    await finishRun(game, []);
    const held = new KeyboardEvent('keydown', { key: 'Enter', repeat: true, cancelable: true });
    again().dispatchEvent(held);
    expect(held.defaultPrevented).toBe(true);
  });

  it('shows no result while a run is paused, however long', async () => {
    const game = await setUp();
    await game.start();
    game.at(20_000);
    escape();
    game.at(21_000);
    expect(result().hidden).toBe(true);
    expect(document.body.dataset.state).toBe('paused');
    game.at(RUN_MS + 60_000);
    expect(result().hidden).toBe(true);
    expect(document.body.dataset.state).toBe('paused');
    expect(game.paintResult).not.toHaveBeenCalled();
  });

  const choose = (song: Song) =>
    document.querySelector<HTMLInputElement>(`input[name="song"][value="${song.id}"]`)!.click();

  describe.each([ARIRANG, DORAJI])('playing $title', (song) => {
    const big = song.notes.flatMap((note, index) => (note.size === 'big' ? [{ ...note, index }] : []));

    it.each(['key', 'touch'])('hits all 32 by %s, sounding the whole chart, and replays it', async (input) => {
      const game = await setUp();
      choose(song);
      await game.start();
      const songs = document.querySelector<HTMLFieldSetElement>('.songs')!;
      expect(songs.disabled).toBe(true);
      const strings = game.box.querySelectorAll('.s');

      for (let t = 0; t <= song.notes.at(-1)!.timeMs; t += 100) {
        game.at(due(t));
        const note = big.find((candidate) => candidate.timeMs === t);
        if (!note) continue;
        if (input === 'key') game.press('sdfjkl'[note.string - 1]!);
        else {
          const touch = new MouseEvent('pointerdown', { button: 0, cancelable: true });
          strings[note.string - 1]!.dispatchEvent(touch);
        }
      }

      expect(game.pluck.mock.calls).toEqual(
        song.notes.map((note, i) => [note.string - 1, { vibrato: noteLengthThirds(i, song.notes) >= 5 }]),
      );
      expect(document.body.dataset.strokes).toBe('1'.repeat(32));
      game.at(RUN_MS);
      expect(score()).toBe('32 of 32 notes');
      expect(game.paintResult.mock.calls).toEqual([[new Set(big.map((note) => note.index)), song.notes]]);
      expect(songs.hidden).toBe(true);

      game.paint.mockClear();
      await game.start(again());
      expect(game.paint.mock.calls).toEqual([[new Set(), song.notes]]);
      expect(game.hits()).toBe('0');
      // The same chart again: its last big note scores when it is due.
      game.at(due(big.at(-1)!.timeMs));
      game.press('sdfjkl'[big.at(-1)!.string - 1]!);
      expect(document.body.dataset.strokes).toBe(`${'0'.repeat(31)}1`);
    });

    it('plays silently through a pause and resume, and misses cost nothing', async () => {
      const game = await setUp({ sound: false });
      choose(song);
      await game.start();
      game.at(due(big[1]!.timeMs) - 100);
      escape();
      game.at(30_000);
      escape();
      game.at(32_700);
      expect(state()).toEqual({ state: 'playing', audio: 'false' });

      game.at(32_800); // 100 ms after the pause's position: the second big note is due
      game.press('sdfjkl'[big[1]!.string - 1]!);
      expect(document.body.dataset.strokes).toBe(`01${'0'.repeat(30)}`);

      game.at(90_000);
      expect(score()).toBe('1 of 32 notes');
      expect(game.scheduleDrums).not.toHaveBeenCalled();
    });
  });

  it.each([
    [ARIRANG, DORAJI],
    [DORAJI, ARIRANG],
  ])('locks the choice of $title at Play, while sound is still starting', async (song, other) => {
    let soundStarted!: () => void;
    const game = await setUp({ startAfter: new Promise<void>((resolve) => (soundStarted = resolve)) });
    const checked = () => document.querySelector<HTMLInputElement>('input[name="song"]:checked')!.value;
    choose(song);
    await game.start();
    expect(state().state).toBeUndefined();

    choose(other);
    expect(checked()).toBe(song.id);

    soundStarted();
    await settle();
    expect(game.paint.mock.calls).toEqual([[new Set(), song.notes]]);
    game.at(RUN_MS);
    choose(other);
    game.paint.mockClear();
    await game.start(again());
    expect(game.paint.mock.calls).toEqual([[new Set(), song.notes]]);
    expect(checked()).toBe(song.id);
  });

  it('chooses Arirang unless Doraji is picked, and says which is playing', async () => {
    const game = await setUp();
    expect(document.querySelector<HTMLInputElement>('input[name="song"]:checked')!.value).toBe('arirang');
    choose(DORAJI);
    await game.start();
    expect(document.querySelector('.sub')!.textContent).toBe('Doraji Taryeong: pluck each big note at its bridge.');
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
