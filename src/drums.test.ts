// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { drumHits, drumSounds, drumsBetween, leadInDrumHits, type DrumHit } from './drums';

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

describe('drumsBetween', () => {
  it('gives the hits from 0 up to, not including, the end', () => {
    const hits = drumsBetween(0, 5400);
    expect(hits).toEqual(leadInDrumHits());
    expect(hits[0]!.timeMs).toBe(0);
    for (const { timeMs } of hits) expect(timeMs).toBeLessThan(5400);
  });

  it('times the hits of a later bar from the start of bar 0', () => {
    expect(drumsBetween(5400, 8100)).toEqual(drumHits(2));
    expect(drumsBetween(5400, 8100)[0]!.timeMs).toBe(5400);
  });

  it('includes a hit at the start and excludes one at the end', () => {
    expect(drumsBetween(900, 1500)).toEqual([BAR_0[3]]);
    expect(drumsBetween(901, 1500)).toEqual([]);
  });
});

describe('drumSounds', () => {
  it('makes a deong of kung and deok at the same time', () => {
    expect(drumSounds({ timeMs: 900, instrument: 'janggu', stroke: 'deong' })).toEqual([
      { timeMs: 900, sound: 'kung' },
      { timeMs: 900, sound: 'deok' },
    ]);
  });

  it.each([
    ['kung', { timeMs: 300, instrument: 'janggu', stroke: 'kung' }],
    ['deok', { timeMs: 300, instrument: 'janggu', stroke: 'deok' }],
    ['buk', { timeMs: 300, instrument: 'buk' }],
    ['jing', { timeMs: 300, instrument: 'jing' }],
  ] as const)('makes one %s sound', (sound, hit) => {
    expect(drumSounds(hit)).toEqual([{ timeMs: 300, sound }]);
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
