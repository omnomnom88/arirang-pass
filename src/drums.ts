/** The drum pattern from docs/spec.md § Data: semachi. No browser code here. */
import { BARS, THIRDS_PER_BAR, THIRD_MS } from './song';

/** The recorded drum sounds. A janggu 'deong' has none of its own. */
export type DrumSound = 'kung' | 'deok' | 'buk' | 'jing';

export type DrumHit =
  | {
      readonly timeMs: number;
      readonly instrument: 'janggu';
      readonly stroke: 'deong' | 'deok' | 'kung';
    }
  | { readonly timeMs: number; readonly instrument: 'buk' | 'jing' };

type Sound =
  | { readonly instrument: 'janggu'; readonly stroke: 'deong' | 'deok' | 'kung' }
  | { readonly instrument: 'buk' | 'jing' };

const DEONG: Sound = { instrument: 'janggu', stroke: 'deong' };
const DEOK: Sound = { instrument: 'janggu', stroke: 'deok' };
const KUNG: Sound = { instrument: 'janggu', stroke: 'kung' };
const BUK: Sound = { instrument: 'buk' };
const JING: Sound = { instrument: 'jing' };

/** What sounds on each of the nine steps of a bar; step 1 is first. */
const BAR: readonly (readonly Sound[])[] = [
  [DEONG, BUK, JING],
  [],
  [],
  [DEONG],
  [],
  [DEOK],
  [KUNG, BUK],
  [DEOK],
  [],
];

/** The bars of drums heard alone before the song. */
const LEAD_IN_BARS = 2;

/**
 * The drum hits of one bar, in time order. barIndex is zero-based; times are
 * milliseconds from the start of bar 0. Instruments that sound together are
 * separate events.
 */
export function drumHits(barIndex: number): DrumHit[] {
  const barStartMs = barIndex * THIRDS_PER_BAR * THIRD_MS;
  return BAR.flatMap((sounds, step) =>
    sounds.map((sound) => ({ timeMs: barStartMs + step * THIRD_MS, ...sound })),
  );
}

/**
 * The drum hits of the two lead-in bars, timed from the start of the lead-in.
 * Note times in song.ts do not include the lead-in.
 */
export function leadInDrumHits(): DrumHit[] {
  return Array.from({ length: LEAD_IN_BARS }, (_, bar) => drumHits(bar)).flat();
}

/**
 * The drum hits of a whole run (the lead-in and then the song) with timeMs in [fromMs, toMs),
 * timed from the start of the lead-in.
 */
export function drumsBetween(fromMs: number, toMs: number): DrumHit[] {
  return Array.from({ length: LEAD_IN_BARS + BARS }, (_, bar) => drumHits(bar))
    .flat()
    .filter(({ timeMs }) => timeMs >= fromMs && timeMs < toMs);
}

/** The sounds that make up a hit: deong is kung and deok played together. */
export function hitSounds(hit: DrumHit): { readonly sound: DrumSound; readonly timeMs: number }[] {
  const { timeMs } = hit;
  const sounds: DrumSound[] =
    hit.instrument !== 'janggu' ? [hit.instrument] : hit.stroke === 'deong' ? ['kung', 'deok'] : [hit.stroke];
  return sounds.map((sound) => ({ sound, timeMs }));
}
