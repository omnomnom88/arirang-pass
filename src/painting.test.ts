import { describe, expect, it } from 'vitest';
import { strokeSlots } from './painting';
import { NOTES } from './song';

// No DOM here: stroke progress needs no browser.
const big = NOTES.flatMap((note, index) => (note.size === 'big' ? [index] : []));
const small = NOTES.flatMap((note, index) => (note.size === 'small' ? [index] : []));
const painted = (slots: boolean[]) => slots.flatMap((on, index) => (on ? [index] : []));

describe('strokeSlots', () => {
  it('has 32 unpainted slots for no hits, and leaves the set alone', () => {
    const hit = new Set<number>();
    expect(strokeSlots(hit)).toEqual(Array(32).fill(false));
    expect(hit.size).toBe(0);
  });

  it('paints each hit big note at its own place, leaving gaps', () => {
    const hit = new Set([big[31]!, big[0]!, big[2]!]);
    const slots = strokeSlots(hit);
    expect(slots).toHaveLength(32);
    expect(painted(slots)).toEqual([0, 2, 31]);
    expect([...hit]).toEqual([big[31], big[0], big[2]]);
  });

  it('paints all 32 strokes when every big note is hit', () => {
    expect(strokeSlots(new Set(big))).toEqual(Array(32).fill(true));
  });

  it.each([[[]], [[big[1]!, big[30]!]], [big]])('ignores small notes (big notes hit: %#)', (hits) => {
    expect(small.length).toBeGreaterThan(0);
    expect(strokeSlots(new Set([...hits, ...small]))).toEqual(strokeSlots(new Set(hits)));
  });
});
