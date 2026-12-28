import { describe, expect, it } from 'vitest';
import { BIG_RADIUS, SMALL_RADIUS, fallingNotes, noteY } from './notes';
import { NOTES } from './song';

describe('noteY', () => {
  it('appears at the top 3600 ms early and reaches the pluck line when due', () => {
    expect(noteY(10_000 - 3601, 10_000)).toBeUndefined();
    expect(noteY(10_000 - 3600, 10_000)).toBe(0);
    expect(noteY(10_000 - 1800, 10_000)).toBe(0.5);
    expect(noteY(10_000, 10_000)).toBe(1);
  });

  it('works before the song starts', () => {
    expect(noteY(-3601, 0)).toBeUndefined();
    expect(noteY(-3600, 0)).toBe(0);
  });
});

describe('fallingNotes', () => {
  const none: ReadonlySet<number> = new Set();

  it('holds big and small notes on their strings', () => {
    const falling = fallingNotes(0, none, 0);
    expect(falling.map(({ note }) => [note.string, note.size])).toEqual(
      NOTES.filter((note) => note.timeMs <= 3600).map((note) => [note.string, note.size]),
    );
    expect(falling.some(({ note }) => note.size === 'small')).toBe(true);
    expect(falling[0]).toEqual({ note: NOTES[0], y: 1 });
  });

  it('keeps an unhit big note on the line, not below it, while it can be hit', () => {
    const first = (now: number, latency: number) => fallingNotes(now, none, latency).find((f) => f.note === NOTES[0]);
    expect(first(220, 0)?.y).toBe(1);
    expect(first(221, 0)).toBeUndefined();
    expect(first(320, 100)?.y).toBe(1);
  });

  it('drops a hit big note, and a small note once it is due', () => {
    expect(fallingNotes(0, new Set([0]), 0).some((f) => f.note === NOTES[0])).toBe(false);
    const small = NOTES[1]!;
    expect(fallingNotes(small.timeMs, none, 0).some((f) => f.note === small)).toBe(true);
    expect(fallingNotes(small.timeMs + 1, none, 0).some((f) => f.note === small)).toBe(false);
  });

  it('draws big notes larger than small ones', () => {
    expect(BIG_RADIUS).toBeGreaterThan(SMALL_RADIUS);
  });
});
