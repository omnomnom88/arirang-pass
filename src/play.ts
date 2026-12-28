/** The Play button: turns sound on, runs the song, pauses it and judges the plucks made during it. */
import type { Audio, StringIndex } from './audio';
import { drumsBetween } from './drums';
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
import { fallingNotes } from './notes';
import { strokeSlots } from './painting';
import { NOTES, STRING_PITCHES, noteLengthThirds, type StringNumber } from './song';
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

/** Rounding in the clock's arithmetic must not lose a drum hit due at the very moment reached. */
const ROUNDING_MS = 0.001;

/** How NOTES[index] sounds when the song plays it. */
const noteSound = (index: number) => ({ vibrato: noteLengthThirds(index) >= VIBRATO_THIRDS });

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
  /** Stops a run and removes the listeners. */
  dispose(): void;
}

/**
 * A click on `button` runs the song, with or without sound, and brings the button back after it.
 * While the song runs, a Pause button stands in its place; it and Escape pause and resume.
 */
export function setUpPlay(
  button: HTMLButtonElement,
  getAudio: () => Audio,
  frames: Frames = browserFrames,
): Play {
  const subtitle = document.querySelector('.sub');
  const message = document.querySelector('.msg');
  const startSubtitle = subtitle?.textContent ?? '';

  const say = (element: Element | null, text: string) => {
    if (element) element.textContent = text;
  };

  let starting = false;
  let disposed = false;
  let pluckInRun: ((string: StringIndex) => boolean) | undefined;
  let stopRun: (() => void) | undefined;
  // Outlives its run: the last drums ring on after it, until the next run or dispose.
  let stopDrums: (() => void) | undefined;

  function cancelDrums(): void {
    stopDrums?.();
    stopDrums = undefined;
  }

  /** Publishes the score: the number of hits, and '1' or '0' for each stroke of the painting. */
  function showScore(hit: ReadonlySet<number>): void {
    document.body.dataset.hits = String(hit.size);
    document.body.dataset.strokes = strokeSlots(hit).map(Number).join('');
  }

  /** Shows the playing state in place of the Play button and its sound note. */
  function showPlaying(game: Game): void {
    document.body.dataset.state = game.state;
    document.body.dataset.audio = String(game.audio);
    showScore(new Set());
    button.hidden = true;
    say(subtitle, 'Pluck each big note at its bridge.');
    say(
      message,
      game.audio
        ? 'Sound is on. Play the strings.'
        : 'Sound could not start. You can still pluck the strings and watch them swing.',
    );
  }

  function showStart(): void {
    delete document.body.dataset.state;
    delete document.body.dataset.audio;
    delete document.body.dataset.hits;
    delete document.body.dataset.strokes;
    button.hidden = false;
    say(subtitle, startSubtitle);
    say(message, 'The song is over. Press Play to play it again.');
  }

  function startRun(audio: Audio, started: Game): void {
    let game = started;
    const run = createRun();
    // A run clock that also tells the audio-clock time of its last reading (null: none), so drums
    // are scheduled from the very sample the song's position comes from.
    const startClock = () => {
      let sample: number | null = null;
      const read = createRunClock(game.audio, () => (sample = audio.clockMs()), () => frames.now());
      return Object.assign(read, { audioAt: () => sample });
    };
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

    const pauseButton = document.createElement('button');
    pauseButton.type = 'button';
    pauseButton.className = 'pause';
    pauseButton.textContent = 'Pause';
    button.after(pauseButton);
    cancelDrums(); // the run before may still be ringing

    /**
     * Schedules all the drums still to come, on the audio clock the song follows: what is left of
     * a resume bar (bar 0's pattern), then the run's from the position reached. `read` is what the
     * clock in use (the bar's while resuming) showed at the audio-clock time `now`.
     */
    function scheduleRunDrums(now: number, read: number): () => void {
      let barLeft = 0;
      let position = before + read;
      let stopBar: (() => void) | undefined;
      if (game.state === 'resuming') {
        barLeft = RESUME_BAR_MS - read;
        position = game.songMs! + LEAD_IN_MS;
        const hits = drumsBetween(read - ROUNDING_MS, RESUME_BAR_MS);
        stopBar = audio.scheduleDrums(hits, (now - read) / 1000);
      }
      const hits = drumsBetween(position - ROUNDING_MS, RUN_MS);
      const stopRest = audio.scheduleDrums(hits, (now + barLeft - position) / 1000);
      return () => {
        stopBar?.();
        stopRest();
      };
    }

    /**
     * Schedules the drums of a clock just started, a run's or a resume bar's, from its first
     * sample: however far the audio clock has gone since, the opening hits are not left out.
     */
    function startDrums(started: ReturnType<typeof startClock>): void {
      const at = started.audioAt();
      if (at !== null) stopDrums = scheduleRunDrums(at, 0);
    }

    /**
     * Keeps the drums with the song: none while it is paused or the audio clock stands still (the
     * song then goes on by the other clock), else scheduled once. After a standstill, only those
     * from the position reached.
     */
    function syncDrums(): void {
      if (!game.audio || game.state === 'paused' || audio.clockMs() === null) {
        cancelDrums();
        return;
      }
      if (stopDrums) return;
      const current = game.state === 'resuming' ? barClock : clock;
      const read = current();
      const at = current.audioAt();
      if (at !== null) stopDrums = scheduleRunDrums(at, read);
    }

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
        syncDrums();
        showState('Paused. Resume gives you one bar first.');
      } else if (game.state === 'paused') {
        if (game.audio) audio.unlock();
        game = resume(game);
        barClock = startClock();
        barCounted = 0;
        startDrums(barClock);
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
          const spentAt = barClock.audioAt();
          clock = startClock();
          // With sound the drums went on when the bar ended, however late this frame is, and
          // the audio clock may have moved between the two clocks' samples.
          const at = clock.audioAt();
          const between = spentAt === null || at === null ? 0 : at - spentAt;
          const late = game.audio ? spent - RESUME_BAR_MS + between : 0;
          before = game.songMs! + LEAD_IN_MS + late;
          showState('Back in the song.');
        }
      }
      // Catches a clock that has stopped, or started, since the last frame.
      syncDrums();
      if (game.state === 'playing') {
        const elapsed = elapsedMs();
        if (elapsed >= RUN_MS) {
          stopRun?.();
          showStart();
          return;
        }
        for (const note of run.dueOrnaments(elapsed - LEAD_IN_MS, latencyMs())) {
          // A stopped context would hold the sound and let it all out when it resumes.
          if (audio.clockMs() !== null) {
            audio.pluck((note.string - 1) as StringIndex, noteSound(NOTES.indexOf(note)));
          }
        }
      }
      // Drawn while paused too, so the held notes follow a change of the window.
      stage?.draw(fallingNotes(songMs(), run.hit, latencyMs()));
      frame = frames.request(update);
    }

    pluckInRun = (index) => {
      if (game.state !== 'playing') return false;
      const string = (index + 1) as StringNumber;
      const now = songMs();
      // The run is over even if no frame has noticed yet.
      const hit = now + LEAD_IN_MS < RUN_MS ? run.pluck(string, now, latencyMs()) : null;
      if (!hit) {
        audio.pluck(index, { muted: true });
        say(message, 'Muted pluck: no penalty.');
        return true;
      }
      // A hit adds its note to the end of the set.
      audio.pluck(index, noteSound([...run.hit].at(-1)!));
      showScore(run.hit);
      const grade = hit.judgement === 'great' ? 'Great' : 'Good';
      say(message, `${grade} · ${STRING_PITCHES[string].name}`);
      stage?.draw(fallingNotes(now, run.hit, latencyMs()));
      return true;
    };

    stopRun = () => {
      frames.cancel(frame);
      document.removeEventListener('keydown', onKeyDown);
      pauseButton.remove();
      stage?.remove();
      pluckInRun = stopRun = undefined;
    };

    startDrums(clock);
    update();
  }

  async function onClick(): Promise<void> {
    // Further clicks, while sound is still starting or the song runs, do nothing.
    if (starting || stopRun) return;
    starting = true;
    const audio = getAudio();
    const game = startPlaying(START, await audio.start());
    starting = false;
    if (disposed) return;
    showPlaying(game);
    startRun(audio, game);
  }
  button.addEventListener('click', onClick);

  return {
    pluck(string) {
      return pluckInRun?.(string) ?? false;
    },
    dispose() {
      disposed = true;
      button.removeEventListener('click', onClick);
      stopRun?.();
      cancelDrums();
    },
  };
}
