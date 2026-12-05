import { AutoMovieEngineMotionSampling } from "@automovie/engine";

import type { IWalkDescentPlan } from "./IWalkDescentPlan";
import { WALK_DESCENT_START } from "./WALK_DESCENT_START";

/**
 * A swinging leg's claim on the pelvis under its schedule.
 * Parameter schedule: The swing's schedule.
 * Returns: The claim, metres, at a ratio of the swing from `START` on, by the
 * lowering the leg asks at that ratio and the claim the descent starts from,
 * a foot's that asks nothing, both in metres.
 */
export function prepareWalkDescentClaim(
  schedule: IWalkDescentPlan,
): (u: number, actual: number, from: number) => number {
  const span: number = schedule.end - WALK_DESCENT_START;
  const rate: number = schedule.rate * span;
  const bend: number = schedule.bend * span * span;
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const carriedRate: (t: number) => number =
    AutoMovieEngineMotionSampling.prepareCarriedRate(1);
  const carriedAcceleration: (t: number) => number =
    AutoMovieEngineMotionSampling.prepareCarriedAcceleration(1);
  return (u: number, actual: number, from: number): number => {
    if (u >= schedule.end) return actual;
    const x: number = Math.max(0, (u - WALK_DESCENT_START) / span);
    return Math.max(
      actual,
      from +
        (schedule.need - from) * share(x) -
        rate * carriedRate(1 - x) +
        bend * carriedAcceleration(1 - x),
    );
  };
}
