/** The game's state and how it changes. No browser code here. */
import { GOOD_MS, judge, nearestNote, type Judgement } from './judge';
import {
  NOTES,
  THIRDS_PER_BAR,
  THIRD_MS,
  songDurationSeconds,
  type Note,
  type SmallNote,
  type StringNumber,
} from './song';

/** The time between the start of a run and the start of the song. */
export const LEAD_IN_MS = 5400;
/** A whole run: the lead-in and the song. */
export const RUN_MS = LEAD_IN_MS + songDurationSeconds() * 1000;

/** The bar between pressing Resume and the song carrying on. */
export const RESUME_BAR_MS = THIRDS_PER_BAR * THIRD_MS;

export interface Game {
  readonly state: 'start' | 'playing' | 'paused' | 'resuming';
  /** False when sound could not start: the game then plays silently. */
  readonly audio: boolean;
  /** The position in the song, in milliseconds, held by a pause. Absent before the first pause. */
  readonly songMs?: number;
  /** While resuming: what is left of the bar before the song carries on. */
  readonly resumeBarMs?: number;
}

export const START: Game = { state: 'start', audio: false };

/** Play was pressed, and sound did or did not start. A game already under way stays as it is. */
export function startPlaying(game: Game, audio: boolean): Game {
  return game.state === 'start' ? { state: 'playing', audio } : game;
}

/** Holds a playing game at `songMs`. Any other game stays as it is. */
export function pause(game: Game, songMs: number): Game {
  return game.state === 'playing' ? { state: 'paused', audio: game.audio, songMs } : game;
}

/** Starts the resume bar of a paused game. Any other game stays as it is. */
export function resume(game: Game): Game {
  return game.state === 'paused' ? { ...game, state: 'resuming', resumeBarMs: RESUME_BAR_MS } : game;
}

/**
 * `elapsedMs` milliseconds went by. A resuming game counts its bar down and then plays on from
 * where it was paused; time past the end of the bar is dropped, so a late frame skips no notes.
 * A playing game that holds a position moves it on. Other games stay as they are.
 */
export function tick(game: Game, elapsedMs: number): Game {
  if (game.state === 'resuming') {
    const left = game.resumeBarMs! - elapsedMs;
    if (left > 0) return { ...game, resumeBarMs: left };
    return { state: 'playing', audio: game.audio, songMs: game.songMs! };
  }
  if (game.state === 'playing' && game.songMs !== undefined) {
    return { ...game, songMs: game.songMs + elapsedMs };
  }
  return game;
}

/**
 * The milliseconds since this call, never going back. With `useAudio` it follows the audio clock
 * for as long as `audioMs` reports one (null: not running), otherwise the monotonic clock.
 */
export function createRunClock(
  useAudio: boolean,
  audioMs: () => number | null,
  monotonicMs: () => number,
): () => number {
  let onAudio: boolean | undefined;
  let elapsed = 0;
  let base = 0;
  let anchor = 0;

  function read(): number {
    const audio = useAudio ? audioMs() : null;
    const now = audio ?? monotonicMs();
    if (onAudio !== (audio !== null)) {
      // The two clocks have different origins: carry on from the time reached.
      onAudio = audio !== null;
      base = elapsed;
      anchor = now;
    }
    elapsed = base + (now - anchor);
    return elapsed;
  }

  read();
  return read;
}

export interface Hit {
  readonly judgement: Exclude<Judgement, 'miss'>;
}

/** The score of one run through the song. Times are milliseconds from the start of the song. */
export function createRun(notes: readonly Note[] = NOTES) {
  /** Indices in `notes` of the big notes hit. */
  const hit = new Set<number>();
  let ornaments = notes.filter((note): note is SmallNote => note.size === 'small');

  return {
    hit: hit as ReadonlySet<number>,

    /** A string was plucked: scores the big note it hits, or returns null if it hits none. */
    pluck(string: StringNumber, pressMs: number, latencyMs: number): Hit | null {
      const candidates = notes.filter(
        (note, index) => note.size === 'big' && note.string === string && !hit.has(index),
      );
      const note = nearestNote(candidates, pressMs, latencyMs);
      if (!note) return null;
      hit.add(notes.indexOf(note));
      return { judgement: judge(pressMs, note.timeMs, latencyMs) as Hit['judgement'] };
    },

    /**
     * The small notes to sound now, each returned only once. One whose big note can still be hit
     * (latency lets a press arrive late) waits; one whose big note was missed is dropped.
     */
    dueOrnaments(nowMs: number, latencyMs: number): SmallNote[] {
      const due: SmallNote[] = [];
      ornaments = ornaments.filter((note) => {
        if (nowMs < note.timeMs) return true;
        if (hit.has(note.precededBy)) {
          due.push(note);
          return false;
        }
        return nowMs - latencyMs <= notes[note.precededBy]!.timeMs + GOOD_MS;
      });
      return due;
    },
  };
}
