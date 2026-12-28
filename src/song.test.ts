import { describe, expect, it } from 'vitest';
import { songDurationSeconds } from './song';

describe('song timing', () => {
  it('lasts 16 bars of 9 thirds of 0.3 s: 43.2 s', () => {
    expect(songDurationSeconds()).toBe(43.2);
  });
});
