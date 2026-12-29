/** The Play button: turns sound on, runs the song, pauses it and judges the plucks made during it. */
import type { Audio, StringIndex } from './audio';
import { drumHits, drumsBetween, hitSounds, type DrumHit } from './drums';
import {
  LEAD_IN_MS,
  RESUME_BAR_MS,
  RUN_MS,
  START,
  createRun,
  createRunClock,
  pause,
  resume,
  startPlaying,
  tick,
  type Game,
} from './game';
import { GOOD_MS } from './judge';
import { fallingNotes } from './notes';
import { strokeSlots } from './painting';
import {
  ARIRANG,
  STRING_PITCHES,
  noteLengthThirds,
  songById,
  type Note,
  type Song,
  type StringNumber,
} from './song';
import { createStage } from './stage';

/** The browser's clock and frames, replaceable in tests. */
export interface Frames {
  /** A monotonic time in milliseconds, for silent play. */
  now(): number;
  request(callback: () => void): number;
  cancel(id: number): void;
}

/** Notes at least this long, in thirds, are played with vibrato. */
const VIBRATO_THIRDS = 5;

/** A resume bar that a frame ends later than this leaves the drums out of step with the notes. */
const LATE_MS = 50;

/** How notes[index] sounds when the song plays it. */
const noteSound = (notes: readonly Note[], index: number) => ({
  vibrato: noteLengthThirds(index, notes) >= VIBRATO_THIRDS,
});

const browserFrames: Frames = {
  now: () => performance.now(),
  request: (callback) => requestAnimationFrame(callback),
  cancel: (id) => cancelAnimationFrame(id),
};

export interface Play {
  /**
   * A string was plucked. While the song plays, this judges and sounds it and returns true;
   * otherwise, also while paused or resuming, it returns false and the pluck is the caller's to
   * sound.
   */
  pluck(string: StringIndex): boolean;
  /**
   * Runs the song as a click on the button does, and plucks every big note on the strings when it
   * is due, so that all of them are hit. Without a click the browser may keep sound off.
   */
  playItself(): void;
  /**
   * Shows the result for the notes hit, as after a song. It does nothing once disposed, or while a
   * run is starting or going on.
   */
  showResult(hit: ReadonlySet<number>): void;
  /** Stops a run and removes the listeners. */
  dispose(): void;
}

/** The line under the score, for a result of `hits` of `total` notes. */
function resultLine(hits: number, total: number): string {
  if (hits === 0) return 'No notes this time, and that is fine. The pass waits for you.';
  if (hits === total) return 'Every note. The mountain pass is whole.';
  return 'Your hits painted this mountain pass.';
}

/**
 * A click on `button` runs the song chosen on the page (Arirang unless another is checked), with
 * or without sound. While the song runs, a Pause button stands in its place; it and Escape pause
 * and resume. After the song, the result takes the place of the painting and the strings, and its
 * Play again button runs the same song afresh.
 * `paint` redraws the painting for the notes hit of a song's `notes`: when a run starts and after
 * each hit. `paintResult` draws the result's painting for all the notes hit in the run.
 */
export function setUpPlay(
  button: HTMLButtonElement,
  getAudio: () => Audio,
  frames: Frames = browserFrames,
  paint: (hit: ReadonlySet<number>, notes: readonly Note[]) => void = () => {},
  paintResult: (hit: ReadonlySet<number>, notes: readonly Note[]) => void = () => {},
): Play {
  const subtitle = document.querySelector<HTMLElement>('.sub');
  const message = document.querySelector('.msg');
  const main = document.querySelector<HTMLElement>('main');
  const result = document.querySelector<HTMLElement>('#result');
  const againButton = result?.querySelector<HTMLButtonElement>('.again');
  const songs = document.querySelector<HTMLFieldSetElement>('.songs');
  const chosenSong = () => songById(songs?.querySelector<HTMLInputElement>('input:checked')?.value);

  const say = (element: Element | null, text: string) => {
    if (element) element.textContent = text;
  };

  let starting = false;
  let disposed = false;
  let pluckInRun: ((string: StringIndex) => boolean) | undefined;
  let stopRun: (() => void) | undefined;

  /**
   * Publishes the score, the number of hits and '1' or '0' for each stroke of the painting, and
   * redraws the painting.
   */
  function showScore(hit: ReadonlySet<number>, song: Song): void {
    document.body.dataset.hits = String(hit.size);
    document.body.dataset.strokes = strokeSlots(hit, song.notes).map(Number).join('');
    paint(hit, song.notes);
  }

  /** Shows the playing state in place of the Play button and its sound note. */
  function showPlaying(game: Game, itself: boolean, song: Song): void {
    document.body.dataset.state = game.state;
    document.body.dataset.audio = String(game.audio);
    showScore(new Set(), song);
    // Stays in place, so the strings do not move, and shows what is playing.
    if (songs) {
      songs.hidden = false;
      songs.disabled = true;
    }
    if (result) result.hidden = true;
    if (main) main.hidden = false;
    if (subtitle) subtitle.hidden = false;
    button.hidden = true;
    const task =
      song === ARIRANG
        ? 'Pluck each big note at its bridge.'
        : `${song.title}: pluck each big note at its bridge.`;
    say(subtitle, itself ? 'The song plays itself.' : task);
    const sound = itself ? 'Sound is on.' : 'Sound is on. Play the strings.';
    const silent = itself
      ? 'Playing without sound. Watch the strings and the painting.'
      : 'Sound could not start. You can still pluck the strings and watch them swing.';
    say(message, game.audio ? sound : silent);
  }

  /** Shows the painting and the score in place of the game. */
  function showResult(hit: ReadonlySet<number>, song: Song): void {
    if (songs) songs.hidden = true;
    delete document.body.dataset.state;
    delete document.body.dataset.audio;
    delete document.body.dataset.hits;
    delete document.body.dataset.strokes;
    const total = strokeSlots(hit, song.notes).length;
    if (main) main.hidden = true;
    if (subtitle) subtitle.hidden = true;
    say(result?.querySelector('.score') ?? null, `${hit.size} of ${total} notes`);
    say(result?.querySelector('.result-line') ?? null, resultLine(hit.size, total));
    paintResult(hit, song.notes);
    if (result) result.hidden = false;
    againButton?.focus();
  }

  function startRun(audio: Audio, started: Game, itself: boolean, song: Song): void {
    let game = started;
    const { notes } = song;
    const run = createRun(notes);
    const startClock = () => createRunClock(game.audio, () => audio.clockMs(), () => frames.now());
    // The run's time is what had gone by when the clock was last started, plus the clock.
    let before = 0;
    let clock = startClock();
    const elapsedMs = () => before + clock();
    // The resume bar has a clock of its own, so the song's position stands still meanwhile.
    let barClock = clock;
    let barCounted = 0;
    const songMs = () => (game.state === 'playing' ? elapsedMs() - LEAD_IN_MS : game.songMs!);
    // Only sound that is heard is late.
    const latencyMs = () => (audio.clockMs() === null ? 0 : audio.latencyMs());
    const box = document.querySelector<HTMLElement>('#strings');
    const stage = box && createStage(box);
    let frame = 0;
    /** When the resume bar ends on the audio clock; undefined if its drums were not scheduled. */
    let barEndMs: number | undefined;
    /** The note a run that plays itself is plucking; undefined for a player's pluck. */
    let own: Note | undefined;

    /**
     * Whether to sound a note the run plucks itself. Not while the clock is stopped, which would
     * hold the sound, nor long after it was due, so that a late frame lets no pile of notes out.
     */
    const inTime = (note: Note) => audio.clockMs() !== null && songMs() - note.timeMs <= GOOD_MS;

    /** Plucks the strings of the big notes that are due and not yet hit. */
    function pluckDue(): void {
      const now = songMs();
      const strings = box?.querySelectorAll<HTMLElement>('.s');
      notes.forEach((note, index) => {
        if (note.size !== 'big' || note.timeMs > now || run.hit.has(index)) return;
        own = note;
        // The string's own button, so that it swings and is judged as a player's pluck is.
        strings?.[note.string - 1]?.click();
        own = undefined;
      });
    }

    /** Schedules hits whose times count from `originMs` on the audio clock. */
    function scheduleDrums(hits: DrumHit[], originMs: number): void {
      audio.scheduleDrums(
        hits.flatMap(hitSounds).map(({ sound, timeMs }) => ({ sound, atMs: originMs + timeMs })),
      );
    }

    /** Schedules the rest of the run's drums, the run being `fromMs` in at `atMs`. */
    function scheduleRest(fromMs: number, atMs: number): void {
      scheduleDrums(drumsBetween(fromMs, RUN_MS), atMs - fromMs);
    }

    const pauseButton = document.createElement('button');
    pauseButton.type = 'button';
    pauseButton.className = 'pause';
    pauseButton.textContent = 'Pause';
    button.after(pauseButton);

    /** Shows a change between playing, paused and resuming. */
    function showState(text: string): void {
      document.body.dataset.state = game.state;
      pauseButton.textContent = game.state === 'playing' ? 'Pause' : 'Resume';
      say(message, text);
    }

    /** Pauses a playing song or resumes a paused one; during the resume bar it does nothing. */
    function togglePause(): void {
      if (game.state === 'playing') {
        const elapsed = elapsedMs();
        if (elapsed >= RUN_MS) return; // over, though no frame has noticed yet
        game = pause(game, elapsed - LEAD_IN_MS);
        audio.cancelDrums();
        showState('Paused. Resume gives you one bar first.');
      } else if (game.state === 'paused') {
        if (game.audio) audio.unlock();
        game = resume(game);
        barClock = startClock();
        barCounted = 0;
        const now = game.audio ? audio.clockMs() : null;
        barEndMs = now === null ? undefined : now + RESUME_BAR_MS;
        if (now !== null) {
          scheduleDrums(drumHits(0), now);
          scheduleRest(game.songMs! + LEAD_IN_MS, now + RESUME_BAR_MS);
        }
        showState('One bar, then the song carries on…');
      }
    }

    function onKeyDown(event: KeyboardEvent): void {
      if (event.key === 'Escape' && !event.repeat) togglePause();
    }
    document.addEventListener('keydown', onKeyDown);
    pauseButton.addEventListener('click', togglePause);
    // A held Enter would otherwise click again and again.
    pauseButton.addEventListener('keydown', (event) => {
      if (event.repeat) event.preventDefault();
    });

    function update(): void {
      if (game.state === 'resuming') {
        const spent = barClock();
        game = tick(game, spent - barCounted);
        barCounted = spent;
        if (game.state === 'playing') {
          before = game.songMs! + LEAD_IN_MS;
          clock = startClock();
          // A late frame (a hidden tab draws none) starts the song late: move the drums with it.
          const now = game.audio ? audio.clockMs() : null;
          if (now !== null && (barEndMs === undefined || Math.abs(now - barEndMs) > LATE_MS)) {
            audio.cancelDrums();
            scheduleRest(before, now);
          }
          showState('Back in the song.');
        }
      }
      if (game.state === 'playing') {
        const elapsed = elapsedMs();
        // Before the end is looked at: a late frame must not leave a note out.
        if (itself) pluckDue();
        if (elapsed >= RUN_MS) {
          stopRun?.();
          showResult(run.hit, song);
          return;
        }
        for (const note of run.dueOrnaments(elapsed - LEAD_IN_MS, latencyMs())) {
          // A stopped context would hold the sound and let it all out when it resumes.
          if (itself ? inTime(note) : audio.clockMs() !== null) {
            audio.pluck((note.string - 1) as StringIndex, noteSound(notes, notes.indexOf(note)));
          }
        }
      }
      // Drawn while paused too, so the held notes follow a change of the window.
      stage?.draw(fallingNotes(songMs(), run.hit, latencyMs(), notes));
      frame = frames.request(update);
    }

    pluckInRun = (index) => {
      if (game.state !== 'playing') return false;
      const string = (index + 1) as StringNumber;
      const now = songMs();
      // The run's own pluck counts as made on its note, however late the frame that makes it.
      const pressMs = own ? own.timeMs + latencyMs() : now;
      // The run is over even if no frame has noticed yet.
      const hit = pressMs + LEAD_IN_MS < RUN_MS ? run.pluck(string, pressMs, latencyMs()) : null;
      if (!hit) {
        audio.pluck(index, { muted: true });
        say(message, 'Muted pluck: no penalty.');
        return true;
      }
      // A hit adds its note to the end of the set.
      if (!own || inTime(own)) audio.pluck(index, noteSound(notes, [...run.hit].at(-1)!));
      showScore(run.hit, song);
      const grade = hit.judgement === 'great' ? 'Great' : 'Good';
      say(message, `${grade} · ${STRING_PITCHES[string].name}`);
      stage?.draw(fallingNotes(now, run.hit, latencyMs(), notes));
      return true;
    };

    stopRun = () => {
      frames.cancel(frame);
      audio.cancelDrums();
      document.removeEventListener('keydown', onKeyDown);
      pauseButton.remove();
      stage?.remove();
      pluckInRun = stopRun = undefined;
    };

    const startMs = game.audio ? audio.clockMs() : null;
    if (startMs !== null) scheduleRest(0, startMs);
    update();
  }

  async function begin(itself: boolean): Promise<void> {
    // Further clicks, while sound is still starting or the song runs, do nothing.
    if (starting || stopRun) return;
    starting = true;
    // Read and locked at the click, not once sound has started: the choice shown is the song run.
    const song = chosenSong();
    if (songs) songs.disabled = true;
    const audio = getAudio();
    const game = startPlaying(START, await audio.start());
    starting = false;
    if (disposed) return;
    showPlaying(game, itself, song);
    startRun(audio, game, itself, song);
  }
  const onClick = () => begin(false);
  button.addEventListener('click', onClick);
  againButton?.addEventListener('click', onClick);
  // It has the focus when the result appears: a key still held must not restart the song.
  const ignoreRepeat = (event: KeyboardEvent) => {
    if (event.repeat) event.preventDefault();
  };
  againButton?.addEventListener('keydown', ignoreRepeat);

  return {
    pluck(string) {
      return pluckInRun?.(string) ?? false;
    },
    playItself() {
      void begin(true);
    },
    showResult(hit) {
      if (disposed || starting || stopRun) return;
      // A link's hits are Arirang's, whatever is chosen.
      showResult(hit, ARIRANG);
    },
    dispose() {
      disposed = true;
      button.removeEventListener('click', onClick);
      againButton?.removeEventListener('click', onClick);
      againButton?.removeEventListener('keydown', ignoreRepeat);
      stopRun?.();
    },
  };
}
