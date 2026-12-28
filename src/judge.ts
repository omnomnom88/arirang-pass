/**
 * Hit judgement from docs/spec.md. No browser code here.
 *
 * All times are milliseconds on one time axis. The latency offset is subtracted
 * from the press before it is compared with a note.
 */
export type Judgement = 'great' | 'good' | 'miss';

/** Largest difference, inclusive, that is still Great. */
export const GREAT_MS = 90;
/** Largest difference, inclusive, that is still a hit. */
export const GOOD_MS = 220;

function differenceMs(pressMs: number, noteMs: number, latencyMs: number): number {
  return Math.abs(pressMs - latencyMs - noteMs);
}

/** Judges a press against one note; early and late presses count alike. */
export function judge(pressMs: number, noteMs: number, latencyMs: number): Judgement {
  const difference = differenceMs(pressMs, noteMs, latencyMs);
  if (difference <= GREAT_MS) return 'great';
  if (difference <= GOOD_MS) return 'good';
  return 'miss';
}

/**
 * The candidate nearest to the latency-corrected press, within GOOD_MS of it
 * (inclusive), or undefined if there is none.
 *
 * Eligibility: every candidate passed in is eligible. The caller filters first,
 * leaving out small notes, notes already hit and notes on other strings; this
 * function keeps no game state.
 *
 * Ties: of two equally near candidates the one with the earlier timeMs wins,
 * whatever their order in the list; of candidates with the same timeMs, the
 * first in the list wins.
 */
export function nearestNote<T extends { readonly timeMs: number }>(
  candidates: readonly T[],
  pressMs: number,
  latencyMs: number,
): T | undefined {
  let nearest: T | undefined;
  let nearestDifference = Infinity;
  for (const note of candidates) {
    const difference = differenceMs(pressMs, note.timeMs, latencyMs);
    if (difference > GOOD_MS) continue;
    if (
      nearest === undefined ||
      difference < nearestDifference ||
      (difference === nearestDifference && note.timeMs < nearest.timeMs)
    ) {
      nearest = note;
      nearestDifference = difference;
    }
  }
  return nearest;
}
