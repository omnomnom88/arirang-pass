/** The Play button: turns sound on, runs the song and judges the plucks made during it. */
import type { Audio, StringIndex } from './audio';
import { LEAD_IN_MS, RUN_MS, START, createRun, createRunClock, startPlaying, type Game } from './game';
import { fallingNotes } from './notes';
import { STRING_PITCHES, type StringNumber } from './song';
import { createStage } from './stage';

/** The browser's clock and frames, replaceable in tests. */
export interface Frames {
  /** A monotonic time in milliseconds, for silent play. */
  now(): number;
  request(callback: () => void): number;
  cancel(id: number): void;
}

const browserFrames: Frames = {
  now: () => performance.now(),
  request: (callback) => requestAnimationFrame(callback),
  cancel: (id) => cancelAnimationFrame(id),
};

export interface Play {
  /**
   * A string was plucked. While the song runs, this judges and sounds it and returns true;
   * otherwise it returns false and the pluck is the caller's to sound.
   */
  pluck(string: StringIndex): boolean;
  /** Stops a run and removes the button's listener. */
  dispose(): void;
}

/** A click on `button` runs the song, with or without sound, and brings the button back after it. */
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
  let pluckInRun: ((string: StringIndex) => void) | undefined;
  let stopRun: (() => void) | undefined;

  /** Shows the playing state in place of the Play button and its sound note. */
  function showPlaying(game: Game): void {
    document.body.dataset.state = game.state;
    document.body.dataset.audio = String(game.audio);
    document.body.dataset.hits = '0';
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
    button.hidden = false;
    say(subtitle, startSubtitle);
    say(message, 'The song is over. Press Play to play it again.');
  }

  function startRun(audio: Audio, game: Game): void {
    const run = createRun();
    const elapsedMs = createRunClock(game.audio, () => audio.clockMs(), () => frames.now());
    const songMs = () => elapsedMs() - LEAD_IN_MS;
    // Only sound that is heard is late.
    const latencyMs = () => (audio.clockMs() === null ? 0 : audio.latencyMs());
    const box = document.querySelector<HTMLElement>('#strings');
    const stage = box && createStage(box);
    let frame = 0;

    function update(): void {
      const elapsed = elapsedMs();
      if (elapsed >= RUN_MS) {
        stopRun?.();
        showStart();
        return;
      }
      const now = elapsed - LEAD_IN_MS;
      for (const note of run.dueOrnaments(now, latencyMs())) {
        // A stopped context would hold the sound and let it all out when it resumes.
        if (audio.clockMs() !== null) audio.pluck((note.string - 1) as StringIndex);
      }
      stage?.draw(fallingNotes(now, run.hit, latencyMs()));
      frame = frames.request(update);
    }

    pluckInRun = (index) => {
      const string = (index + 1) as StringNumber;
      const now = songMs();
      // The run is over even if no frame has noticed yet.
      const hit = now + LEAD_IN_MS < RUN_MS ? run.pluck(string, now, latencyMs()) : null;
      if (!hit) {
        audio.pluck(index, { muted: true });
        say(message, 'Muted pluck: no penalty.');
        return;
      }
      audio.pluck(index);
      document.body.dataset.hits = String(run.hit.size);
      const grade = hit.judgement === 'great' ? 'Great' : 'Good';
      say(message, `${grade} · ${STRING_PITCHES[string].name}`);
      stage?.draw(fallingNotes(now, run.hit, latencyMs()));
    };

    stopRun = () => {
      frames.cancel(frame);
      stage?.remove();
      pluckInRun = stopRun = undefined;
    };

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
      pluckInRun?.(string);
      return pluckInRun !== undefined;
    },
    dispose() {
      disposed = true;
      button.removeEventListener('click', onClick);
      stopRun?.();
    },
  };
}
