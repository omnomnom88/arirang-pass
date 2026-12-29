/** Where the falling notes are on their way to the pluck line. No browser code here. */
import { GOOD_MS } from './judge';
import { NOTES, type Note } from './song';

/** How long before it is due a note appears at the top. */
export const FALL_MS = 3600;

/** Drawn sizes in CSS pixels: the big notes are played, the small ones are ornaments. */
export const BIG_RADIUS = 14;
export const SMALL_RADIUS = 7;

/**
 * How far a note has fallen: 0 at the top, 1 at the pluck line (more once past it), or
 * undefined before it appears. Both times are milliseconds from the start of the song.
 */
export function noteY(nowMs: number, noteMs: number): number | undefined {
  const sinceAppeared = nowMs - (noteMs - FALL_MS);
  return sinceAppeared < 0 ? undefined : sinceAppeared / FALL_MS;
}

export interface FallingNote {
  readonly note: Note;
  /** From 0, the top, to 1, the pluck line. */
  readonly y: number;
}

/**
 * The notes to draw at `nowMs`. A small note leaves once it is due. A big note that is not yet
 * hit waits on the pluck line, never below it where the keys are, for as long as a press could
 * still hit it. `hit` holds the indices in `notes` of the big notes already hit.
 */
export function fallingNotes(
  nowMs: number,
  hit: ReadonlySet<number>,
  latencyMs: number,
  notes: readonly Note[] = NOTES,
): FallingNote[] {
  const falling: FallingNote[] = [];
  notes.forEach((note, index) => {
    const y = noteY(nowMs, note.timeMs);
    if (y === undefined || hit.has(index)) return;
    const lastMs = note.size === 'big' ? note.timeMs + GOOD_MS + latencyMs : note.timeMs;
    if (nowMs <= lastMs) falling.push({ note, y: Math.min(y, 1) });
  });
  return falling;
}
