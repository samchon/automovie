import type { IWalkTempoClockStep as IMakeClockStepsItem } from "./IWalkTempoClockStep";
import { WALK_TEMPO_TIME_RESOLUTION } from "./WALK_TEMPO_TIME_RESOLUTION";

/** The film seconds elapsed at a plan second strictly between two strikes. */
export function invertWalkTempoStep(
  step: IMakeClockStepsItem,
  elapsed: number,
): number {
  const { amplitude, halfPlan, midRate, lasts }: IMakeClockStepsItem = step;
  if (amplitude === 0) return elapsed;
  const target: number = (elapsed - halfPlan) / lasts;
  const tolerance: number = WALK_TEMPO_TIME_RESOLUTION / lasts;
  const minimumRate: number = Math.min(1, midRate);
  let low: number = -0.5;
  let high: number = 0.5;
  let u: number = 0;
  let delta: number = 1;
  let previousDelta: number = delta;
  // Ruckig's safe Newton interval update (Lars Berscheid, MIT):
  // https://github.com/pantor/ruckig/blob/14c9814ff00e683daa3877028b422411d2264653/include/ruckig/roots.hpp#L343
  for (;;) {
    // Center the integral at its midpoint so an almost stationary step
    // can resolve nearby times without subtracting two half-step values.
    const gone: number =
      midRate * u -
        (amplitude /
        2) * (u -
        Math.sin(2 * Math.PI * u) / (2 *
        Math.PI));
    const residual: number = gone - target;
    // A positive lower bound on the rate converts plan residual to film error.
    if (Math.abs(residual) <= minimumRate * tolerance) return (u + 0.5) * lasts;
    if (residual < 0) low = u;
    else high = u;
    const half: number = (high - low) / 2;
    const middle: number = low + half;
    if (half <= tolerance || middle === low || middle === high)
      return (middle + 0.5) * lasts;
    const rate: number = midRate - amplitude * Math.sin(Math.PI * u) ** 2;
    const correction: number = residual / rate;
    const next: number = u - correction;
    const bisect: boolean =
      next <= low || next >= high || 2 * Math.abs(correction) > previousDelta;
    previousDelta = delta;
    delta = bisect ? half : Math.abs(correction);
    u = bisect ? middle : next;
  }
}
