import type { FixedSeatPair } from "../FixedSeatPair";

/**
 * Maximum of a_cos(t)+b_sin(t) on one clinical interval.
 */
export function maximum(a: number, b: number, limits: FixedSeatPair): number {
  const [lo, hi]: FixedSeatPair = limits;
  const phase: number = Math.atan2(b, a);
  if (phase >= lo && phase <= hi) return phase;
  return a * Math.cos(lo) + b * Math.sin(lo) >=
    a * Math.cos(hi) + b * Math.sin(hi)
    ? lo
    : hi;
}
