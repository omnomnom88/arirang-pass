/** Song timing from docs/spec.md § Data. No browser code here. */
export const BARS = 16;
export const THIRDS_PER_BAR = 9;
/** One third lasts 0.3 s. Kept in milliseconds so sums stay exact. */
export const THIRD_MS = 300;

export function songDurationSeconds(): number {
  return (BARS * THIRDS_PER_BAR * THIRD_MS) / 1000;
}
