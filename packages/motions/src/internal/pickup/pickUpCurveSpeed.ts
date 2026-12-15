import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

import { derivative } from "../trace-timing/human-trace-keyed/derivative";
import { peak } from "../trace-timing/human-trace-keyed/peak";
import { pickUpCurveTerms } from "./pickUpCurveTerms";
import { pickUpSpeedWithin } from "./pickUpSpeedWithin";

/**
 * Peak scalar or vector speed on the portions of segments in the repair.
 *
 * As in Ruckig 14c9814, include stationary speeds between knots. For a
 * vector the polynomial to maximize is the squared norm of the velocity.
 * Differentiate in seconds before normalizing the argument to [0, 1].
 * With a supplied floor return the larger of that floor and the peak.
 */
export function pickUpCurveSpeed(
  curve: IAutoMovieMotionHumanPreparedCurve,
  start: number,
  end: number,
  floor: number = 0,
  solve: typeof peak = peak,
): number {
  let fastest: number = floor;
  for (let i: number = 0; i + 1 < curve.times.length; ++i) {
    const a: number = Math.max(start, curve.times[i]!);
    const b: number = Math.min(end, curve.times[i + 1]!);
    if (b <= a) continue;
    const squared: number[] = [];
    for (let axis: number = 0; axis < curve.width; ++axis) {
      const rate: number[] = derivative(pickUpCurveTerms(curve, i, axis, a));
      if (rate.length === 0) continue;
      let factor: number = 1;
      for (let j: number = 1; j < rate.length; ++j) {
        factor *= b - a;
        rate[j] = rate[j]! * factor;
      }
      if (curve.width === 1) {
        if (!pickUpSpeedWithin(rate, fastest, false))
          fastest = Math.max(fastest, solve(rate));
        continue;
      }
      for (let j: number = 0; j < rate.length; ++j)
        for (let k: number = 0; k < rate.length; ++k)
          squared[j + k] = (squared[j + k] ?? 0) + rate[j]! * rate[k]!;
    }
    if (squared.length > 0 && !pickUpSpeedWithin(squared, fastest, true))
      fastest = Math.max(fastest, Math.sqrt(solve(squared)));
  }
  return fastest;
}
