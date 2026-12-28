import { describe, expect, it } from 'vitest';
import { gridCells, strokeSlots } from './painting';
import { NOTES } from './song';

// No DOM here: stroke progress needs no browser.
const big = NOTES.flatMap((note, index) => (note.size === 'big' ? [index] : []));
const small = NOTES.flatMap((note, index) => (note.size === 'small' ? [index] : []));
const painted = (slots: boolean[]) => slots.flatMap((on, index) => (on ? [index] : []));

describe('gridCells', () => {
  it('splits a 1600x800 image into 32 cells of 200x200', () => {
    const cells = gridCells(1600, 800);
    expect(cells).toHaveLength(32);
    expect(cells[0]).toEqual({ x: 0, y: 0, w: 200, h: 200 });
    expect(cells[31]).toEqual({ x: 1400, y: 600, w: 200, h: 200 });
  });

  it('orders the cells row by row, 8 to a row', () => {
    gridCells(1600, 800).forEach((cell, n) => {
      expect(cell).toEqual({ x: (n % 8) * 200, y: Math.floor(n / 8) * 200, w: 200, h: 200 });
    });
  });

  it('covers every pixel exactly once when the size does not divide evenly', () => {
    const covered = new Uint8Array(1601 * 803);
    for (const { x, y, w, h } of gridCells(1601, 803)) {
      expect(x + w).toBeLessThanOrEqual(1601);
      expect(y + h).toBeLessThanOrEqual(803);
      for (let row = y; row < y + h; row++) {
        for (let column = x; column < x + w; column++) covered[row * 1601 + column]!++;
      }
    }
    expect(covered.every((times) => times === 1)).toBe(true);
  });

  it('gives the leftover pixels to the last column and row', () => {
    const cells = gridCells(1601, 803);
    expect(cells[0]).toEqual({ x: 0, y: 0, w: 200, h: 200 });
    expect(cells[31]).toEqual({ x: 1400, y: 600, w: 201, h: 203 });
  });

  it.each([
    [0, 800],
    [1600, 0],
    [0, 0],
  ])('throws for a %ix%i image', (width, height) => {
    expect(() => gridCells(width, height)).toThrow('size');
  });
});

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
