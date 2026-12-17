import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanReach,
  IAutoMovieResult,
} from "@automovie/interface";

import { resolveHumanDominance } from "../human-performance-reading/resolveHumanDominance";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { prepareHumanReachMeasurement } from "../reach-placement/prepareHumanReachMeasurement";

/**
 * Pick the hand that a goal leaves the more reach to spare.
 *
 * Each arm's remaining reach is its length within the reach margin less the
 * distance from its shoulder to the target. A target as far from both, as one
 * on the body's midline is, goes to the dominant hand (Bryden, Pryde and Roy
 * 2000).
 *
 * @param context The performer as the action is entered.
 * @param props The goal, the left hand's own target where it has one, and the
 *   second the targets are read at.
 * @returns The hand. With one arm's target unreadable, its findings and the
 *   other hand.
 */
export function reachSide(
  context: IAutoMovieMotionHumanActionContext,
  props: Omit<IAutoMovieMotionHumanReach.ISide, "time"> & { time?: number },
): IAutoMovieResult<AutoMovieHumanSide, IAutoMovieMotionError, AutoMovieHumanSide | null> {
  const { goal, leftTarget, time = 0 }: typeof props = props;
  const left: ReturnType<ReturnType<typeof prepareHumanReachMeasurement>> =
    prepareHumanReachMeasurement(context, {
      limb: "leftArm",
      side: "left",
      target: leftTarget ?? goal.target,
    })(time);
  const right: ReturnType<ReturnType<typeof prepareHumanReachMeasurement>> =
    prepareHumanReachMeasurement(context, {
      limb: "rightArm",
      side: "right",
      target: goal.target,
    })(time);
  if (!left.success)
    return withContactWarnings(
      right.success
        ? { success: false, value: "right", errors: left.errors }
        : {
            success: false,
            value: null,
            errors: [...left.errors, ...right.errors],
          },
      left,
      right,
    );
  if (!right.success)
    return withContactWarnings(
      { success: false, value: "left", errors: right.errors },
      left,
      right,
    );
  const spare: number = left.value.slack - right.value.slack;
  const value: AutoMovieHumanSide =
    spare > 0
      ? "left"
      : spare < 0
        ? "right"
        : (context.dominance ?? resolveHumanDominance({})).hand;
  return withContactWarnings({ success: true, value }, left, right);
}
