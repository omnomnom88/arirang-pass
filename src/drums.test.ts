// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { drumHits, drumsBetween, hitSounds, leadInDrumHits, type DrumHit } from './drums';
import { RUN_MS } from './game';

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
  it('is the lead-in from 0 up to 5400 ms', () => {
    const hits = drumsBetween(0, 5400);
    expect(hits).toEqual(leadInDrumHits());
    expect(hits[0]!.timeMs).toBe(0);
    expect(hits.every(({ timeMs }) => timeMs < 5400)).toBe(true);
  });

  it('is bar 2, the first of the song, from 5400 up to 8100 ms', () => {
    expect(drumsBetween(5400, 8100)).toEqual(drumHits(2));
    expect(drumsBetween(5400, 8100)[0]!.timeMs).toBe(5400);
  });

  it('ends with the song', () => {
    const hits = drumsBetween(0, RUN_MS);
    expect(hits).toHaveLength(18 * BAR_0.length);
    expect(hits.every(({ timeMs }) => timeMs < 48_600)).toBe(true);
    expect(drumsBetween(48_600, 100_000)).toEqual([]);
  });
});

describe('hitSounds', () => {
  it('plays deong as kung and deok together', () => {
    expect(hitSounds({ timeMs: 900, instrument: 'janggu', stroke: 'deong' })).toEqual([
      { sound: 'kung', timeMs: 900 },
      { sound: 'deok', timeMs: 900 },
    ]);
  });

  it.each([
    [{ timeMs: 1800, instrument: 'janggu', stroke: 'kung' }, 'kung'],
    [{ timeMs: 1800, instrument: 'janggu', stroke: 'deok' }, 'deok'],
    [{ timeMs: 1800, instrument: 'buk' }, 'buk'],
    [{ timeMs: 1800, instrument: 'jing' }, 'jing'],
  ] as const)('plays %o as one sound', (hit, sound) => {
    expect(hitSounds(hit)).toEqual([{ sound, timeMs: 1800 }]);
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
