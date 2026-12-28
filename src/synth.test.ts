// @vitest-environment node
// Runs without a DOM, so the synth cannot depend on the browser.
import { describe, expect, it } from 'vitest';
import { STRING_PITCHES } from './song';
import { STRING_FREQUENCIES_HZ, karplusStrong } from './synth';
import { cents, measureFundamental } from './test-helpers/pitch';

const FREQUENCIES = [293.66, 329.63, 392, 440, 493.88, 587.33];
const SECONDS = 1.5;

function rms(samples: Float32Array): number {
  return Math.sqrt(samples.reduce((sum, value) => sum + value * value, 0) / samples.length);
}

describe('pitch measurement', () => {
  it.each([293.66, 440, 587.33])('reads a %s Hz sine, also 6 cents sharp, within 1 cent', (freq) => {
    for (const target of [freq, freq * 2 ** (6 / 1200)]) {
      const sine = Float32Array.from({ length: 44100 }, (_, i) =>
        Math.sin((2 * Math.PI * target * i) / 44100),
      );
      expect(Math.abs(cents(measureFundamental(sine, 44100), target))).toBeLessThan(1);
    }
  });
});

describe('karplusStrong', () => {
  it('has the pitches of the six strings in the song data', () => {
    expect(STRING_FREQUENCIES_HZ).toEqual(FREQUENCIES);
    expect(Object.values(STRING_PITCHES).map((pitch) => pitch.frequencyHz)).toEqual(FREQUENCIES);
  });

  // 48000 Hz is the other common rate of a real AudioContext.
  describe.each([44100, 48000])('at %i Hz', (sampleRate) => {
    it.each(FREQUENCIES)('is within 5 cents of %s Hz', (freq) => {
      const samples = karplusStrong(freq, sampleRate, SECONDS);
      const measured = measureFundamental(samples, sampleRate);
      expect(Math.abs(cents(measured, freq))).toBeLessThanOrEqual(5);
    });

    it.each(FREQUENCIES)('stays within -1..1 and dies away at %s Hz', (freq) => {
      const samples = karplusStrong(freq, sampleRate, SECONDS);
      expect(samples).toHaveLength(sampleRate * SECONDS);
      expect(samples.every((value) => Number.isFinite(value) && Math.abs(value) <= 1)).toBe(true);
      const tenth = Math.floor(samples.length / 10);
      const first = rms(samples.subarray(0, tenth));
      expect(first).toBeGreaterThan(0.05);
      expect(rms(samples.subarray(-tenth))).toBeLessThan(0.2 * first);
    });
  });

  it('gives the same samples for the same call', () => {
    expect(karplusStrong(440, 44100, 0.1)).toEqual(karplusStrong(440, 44100, 0.1));
  });
});
