// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { drumHits, leadInDrumHits, type DrumHit } from './drums';

const BAR_0: DrumHit[] = [
  { timeMs: 0, instrument: 'janggu', stroke: 'deong' },
  { timeMs: 0, instrument: 'buk' },
  { timeMs: 0, instrument: 'jing' },
  { timeMs: 900, instrument: 'janggu', stroke: 'deong' },
  { timeMs: 1500, instrument: 'janggu', stroke: 'deok' },
  { timeMs: 1800, instrument: 'janggu', stroke: 'kung' },
  { timeMs: 1800, instrument: 'buk' },
  { timeMs: 2100, instrument: 'janggu', stroke: 'deok' },
];

describe('drumHits', () => {
  it('plays semachi with buk and jing in bar 0', () => {
    expect(drumHits(0)).toEqual(BAR_0);
  });

  it('repeats the bar 2700 ms later in bar 1', () => {
    expect(drumHits(1)).toEqual(BAR_0.map((hit) => ({ ...hit, timeMs: hit.timeMs + 2700 })));
  });
});

describe('leadInDrumHits', () => {
  it('is exactly the first two bars', () => {
    expect(leadInDrumHits()).toEqual([...drumHits(0), ...drumHits(1)]);
  });

  it('stays on 300 ms steps within [0, 5400) ms', () => {
    for (const { timeMs } of leadInDrumHits()) {
      expect(timeMs % 300).toBe(0);
      expect(timeMs).toBeGreaterThanOrEqual(0);
      expect(timeMs).toBeLessThan(5400);
    }
  });
});
