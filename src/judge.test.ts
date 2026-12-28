// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { judge, nearestNote } from './judge';
import { NOTES } from './song';

describe('judge', () => {
  it.each([
    [90, 'great'],
    [91, 'good'],
    [220, 'good'],
    [221, 'miss'],
  ])('judges a press %i ms early or late as %s', (difference, expected) => {
    expect(judge(1000 - difference, 1000, 0)).toBe(expected);
    expect(judge(1000 + difference, 1000, 0)).toBe(expected);
  });

  it('subtracts the latency from the press', () => {
    expect(judge(1000, 1050, 50)).toBe('good');
    expect(judge(1150, 1000, 150)).toBe('great');
    expect(judge(850, 1000, 150)).toBe('miss');
  });
});

describe('nearestNote', () => {
  const note = { timeMs: 1000 };

  it('finds nothing among no candidates', () => {
    expect(nearestNote([], 1000, 0)).toBeUndefined();
  });

  it('chooses the nearest candidate, not the first in reach', () => {
    const near = { timeMs: 1100 };
    expect(nearestNote([note, near, { timeMs: 1300 }], 1080, 0)).toBe(near);
  });

  it('includes a note exactly 220 ms away, early or late', () => {
    expect(nearestNote([note], 780, 0)).toBe(note);
    expect(nearestNote([note], 1220, 0)).toBe(note);
  });

  it('excludes a note 221 ms away', () => {
    expect(nearestNote([note], 779, 0)).toBeUndefined();
    expect(nearestNote([note], 1221, 0)).toBeUndefined();
  });

  it('subtracts the latency from the press', () => {
    const later = { timeMs: 1150 };
    expect(nearestNote([note, later], 1150, 150)).toBe(note);
    expect(nearestNote([note], 1370, 150)).toBe(note);
    expect(nearestNote([note], 850, 150)).toBeUndefined();
  });

  it('prefers the earlier of two equally near notes, in any list order', () => {
    const later = { timeMs: 1200 };
    expect(nearestNote([note, later], 1100, 0)).toBe(note);
    expect(nearestNote([later, note], 1100, 0)).toBe(note);
  });

  it('prefers the first listed of two notes at the same time', () => {
    const first = { timeMs: 1000, id: 'first' };
    const second = { timeMs: 1000, id: 'second' };
    expect(nearestNote([first, second], 1000, 0)).toBe(first);
  });

  it('considers only the candidates the caller lets through', () => {
    const hit = new Set([NOTES[0]]);
    const eligible = NOTES.filter((n) => n.size === 'big' && n.string === 1 && !hit.has(n));
    // A press on the first note, already hit, does not reach any other big note.
    expect(nearestNote(eligible, NOTES[0].timeMs, 0)).toBeUndefined();
    expect(nearestNote(eligible, eligible[0].timeMs, 0)).toBe(eligible[0]);
  });
});
