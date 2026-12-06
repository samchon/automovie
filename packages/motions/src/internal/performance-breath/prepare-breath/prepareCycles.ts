import { AutoMovieEngineMath } from "@automovie/engine";

import type { ICycles } from "./ICycles";
import type { IExertionRead } from "./IExertionRead";
import { EXERTION_RATE } from "./EXERTION_RATE";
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
    const bound: number = (cycles - phase) / slowest;
    return AutoMovieEngineMath.bracketedRoot(
      (t: number): number => at(t) - cycles,
      Math.min(0, bound),
      Math.max(0, bound),
      TIME_TOLERANCE,
    );
  }
  return { at, time };
}
