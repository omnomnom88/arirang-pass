/**
 * Karplus-Strong plucked-string synthesis (docs/spec.md § Technology). No
 * browser code here.
 */

/** The six strings, lowest first: D4 E4 G4 A4 B4 D5. */
export const STRING_FREQUENCIES_HZ = [293.66, 329.63, 392, 440, 493.88, 587.33] as const;

/** Loudest sample of a pluck, leaving headroom below full scale. */
const PEAK = 0.9;
/** How far the string has died away when the buffer ends: 0.01 is -40 dB. */
const END_LEVEL = 0.01;

/** Small seeded noise generator (mulberry32), so a pluck is reproducible. */
function seededNoise(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return (((t ^ (t >>> 14)) >>> 0) / 2 ** 32) * 2 - 1;
  };
}

/**
 * One plucked string as mono samples within -1..1.
 *
 * A burst of noise circulates in a delay line. Each pass averages neighbouring
 * samples, so the high harmonics fade first, and loses a little level. The
 * loop lasts exactly one period: the delay line gives the whole samples, the
 * averaging half a sample and an all-pass filter the remaining fraction.
 */
export function karplusStrong(freq: number, sampleRate: number, seconds: number): Float32Array {
  const samples = new Float32Array(Math.round(sampleRate * seconds));
  const period = sampleRate / freq;
  // Keeps the all-pass delay within 0.1..1.1 samples, where it is well behaved.
  const delay = Math.floor(period - 0.6);
  const fraction = period - 0.5 - delay;
  const allpass = (1 - fraction) / (1 + fraction);
  const lossPerPeriod = END_LEVEL ** (1 / (freq * seconds));

  // The pluck: slightly softened noise with no constant offset.
  const noise = seededNoise(1);
  const burst = new Float32Array(Math.min(delay + 1, samples.length));
  let previous = noise();
  let sum = 0;
  for (let i = 0; i < burst.length; i++) {
    const next = noise();
    burst[i] = (previous + next) / 2;
    previous = next;
    sum += burst[i];
  }
  samples.set(burst.map((value) => value - sum / burst.length));

  let lastIn = 0;
  let lastOut = 0;
  for (let i = delay + 1; i < samples.length; i++) {
    const averaged = (samples[i - delay] + samples[i - delay - 1]) / 2;
    lastOut = allpass * (averaged - lastOut) + lastIn;
    lastIn = averaged;
    samples[i] = lossPerPeriod * lastOut;
  }

  const loudest = samples.reduce((max, value) => Math.max(max, Math.abs(value)), 0);
  return loudest > 0 ? samples.map((value) => (value / loudest) * PEAK) : samples;
}
