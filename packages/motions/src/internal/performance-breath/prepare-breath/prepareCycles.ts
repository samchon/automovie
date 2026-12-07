import { AutoMovieEngineMath } from "@automovie/engine";

import { EXERTION_RATE } from "./EXERTION_RATE";
import type { ICycles } from "./ICycles";
import type { IExertionRead } from "./IExertionRead";
import { TIME_TOLERANCE } from "./TIME_TOLERANCE";

/**
 * The breaths taken by a second, and the second a number of breaths is taken
 * by. The count's rate stays between the resting and the hardest rate, which
 * brackets its inverse.
 */
export function prepareCycles(
  rate: number,
  phase: number,
  exertion: (t: number) => IExertionRead,
): ICycles {
  const slowest: number = Math.min(rate, EXERTION_RATE) / 60;
  const gain: number = EXERTION_RATE - rate;
  function at(t: number): number {
    return phase + (rate * t + gain * exertion(t).driven) / 60;
  }
  function time(cycles: number): number {
    if (cycles === phase) return 0;
    const bound: number = (cycles - phase) / slowest;
    const f = (t: number): number => at(t) - cycles;
    if (Math.abs(f(bound)) <= 1e-12) return bound;
    let lo: number = Math.min(0, bound);
    let hi: number = Math.max(0, bound);
    if (f(lo) * f(hi) >= 0) {
      const pad: number = Math.max(TIME_TOLERANCE, Math.abs(bound) * 1e-9);
      if (bound >= 0) hi += pad;
      else lo -= pad;
    }
    return AutoMovieEngineMath.bracketedRoot(f, lo, hi, TIME_TOLERANCE);
  }
  return { at, time };
}
