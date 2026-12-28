/** The drum pattern from docs/spec.md § Data: semachi. No browser code here. */
import { THIRDS_PER_BAR, THIRD_MS } from './song';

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

const BAR_MS = THIRDS_PER_BAR * THIRD_MS;

/** A recorded drum sound: one for each file. */
export type DrumSound = 'kung' | 'deok' | 'buk' | 'jing';

/** The recorded sounds a hit is made of: a deong is kung and deok played together. */
export function drumSounds(hit: DrumHit): { timeMs: number; sound: DrumSound }[] {
  const { timeMs } = hit;
  let sounds: DrumSound[];
  if (hit.instrument !== 'janggu') sounds = [hit.instrument];
  else sounds = hit.stroke === 'deong' ? ['kung', 'deok'] : [hit.stroke];
  return sounds.map((sound) => ({ timeMs, sound }));
}

/** The bars of drums heard alone before the song. */
const LEAD_IN_BARS = 2;

/**
 * The drum hits of one bar, in time order. barIndex is zero-based; times are
 * milliseconds from the start of bar 0. Instruments that sound together are
 * separate events.
 */
export function drumHits(barIndex: number): DrumHit[] {
  const barStartMs = barIndex * BAR_MS;
  return BAR.flatMap((sounds, step) =>
    sounds.map((sound) => ({ timeMs: barStartMs + step * THIRD_MS, ...sound })),
  );
}

/**
 * The drum hits in [fromMs, toMs), in time order, of the pattern repeated from 0: a hit at toMs
 * is left out.
 */
export function drumsBetween(fromMs: number, toMs: number): DrumHit[] {
  const first = Math.max(0, Math.floor(fromMs / BAR_MS));
  const bars = Math.max(0, Math.ceil(toMs / BAR_MS) - first);
  return Array.from({ length: bars }, (_, bar) => drumHits(first + bar))
    .flat()
    .filter(({ timeMs }) => timeMs >= fromMs && timeMs < toMs);
}

/**
 * The drum hits of the two lead-in bars, timed from the start of the lead-in.
 * Note times in song.ts do not include the lead-in.
 */
export function leadInDrumHits(): DrumHit[] {
  return Array.from({ length: LEAD_IN_BARS }, (_, bar) => drumHits(bar)).flat();
}
