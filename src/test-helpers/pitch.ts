/**
 * Fundamental frequency by autocorrelation. The first estimate is the strongest
 * peak between 200 and 1000 Hz; it is then refined on peaks up to 32 periods
 * away, where a fraction of a sample matters 32 times less.
 */
export function measureFundamental(samples: Float32Array, sampleRate: number): number {
  const windowLength = 16384;
  const correlation = (lag: number) => {
    let sum = 0;
    for (let i = 0; i < windowLength; i++) sum += samples[i] * samples[i + lag];
    return sum;
  };
  /** Lag of the highest correlation in from..to, between samples by a parabola. */
  const peak = (from: number, to: number) => {
    let best = from;
    let bestValue = -Infinity;
    for (let lag = from; lag <= to; lag++) {
      const value = correlation(lag);
      if (value > bestValue) [best, bestValue] = [lag, value];
    }
    const before = correlation(best - 1);
    const after = correlation(best + 1);
    return best + (before - after) / (2 * (before - 2 * bestValue + after));
  };

  let period = peak(Math.floor(sampleRate / 1000), Math.ceil(sampleRate / 200));
  for (const periods of [2, 4, 8, 16, 32]) {
    const expected = Math.round(period * periods);
    period = peak(expected - 3, expected + 3) / periods;
  }
  return sampleRate / period;
}

/** How far `measured` is from `target`, in cents; positive when sharp. */
export const cents = (measured: number, target: number) => 1200 * Math.log2(measured / target);
