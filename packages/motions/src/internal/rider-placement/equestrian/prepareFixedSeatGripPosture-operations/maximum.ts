import type { Pair } from "./Pair";

/**
 * Maximum of a_cos(t)+b_sin(t) on one clinical interval.
 */
export function maximum(a: number, b: number, limits: Pair): number {
  const [lo, hi]: Pair = limits;
  const phase: number = Math.atan2(b, a);
  if (phase >= lo && phase <= hi) return phase;
  return a * Math.cos(lo) + b * Math.sin(lo) >=
    a * Math.cos(hi) + b * Math.sin(hi)
    ? lo
    : hi;
}
