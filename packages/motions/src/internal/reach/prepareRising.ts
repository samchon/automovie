import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanLimits,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanLimits } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanLimits";
import type { IGap } from "./IGap";

/**
 * The least rise onto the balls of both feet that lifts the shoulder to bring
 * a target above it within reach, degrees of heel rise, within the ankle's
 * plantar flexion. The shoulder must rise by `L` solving
 * `h^2 + (v_y - L)^2 = R^2`, its least root, for the target's horizontal
 * offset `h` and height `v_y` over the shoulder. Rocking the foot by `a`
 * about the ball lifts the ankle, which sits `d` behind the ball and `e`
 * above it, by `d sin a + e (cos a - 1)`, so `a` solves
 * `sqrt(d^2 + e^2) sin(a + atan2(e, d)) = L + e`. None where the horizontal
 * offset alone is beyond reach, or the rise passes the ankle's range.
 */
export function prepareRising(
  context: IAutoMovieMotionHumanActionContext,
): (gap: IGap) => number | null {
  const ball: IAutoMovieVector3 = context.body.surfaces.sockets.ballLeft.point;
  const d: number = Math.hypot(ball.x, ball.z);
  const e: number = -ball.y;
  const lever: number = Math.hypot(d, e);
  const laid: number = Math.atan2(e, d);
  const flexion: IAutoMovieMotionHumanLimits.IRange | undefined =
    AutoMovieMotionHumanLimits.of(context).joints.leftFoot?.flexion;
  const room: number =
    flexion === undefined
      ? Infinity
      : Math.max(Math.abs(flexion.minimum), Math.abs(flexion.maximum));
  return (gap: IGap): number | null => {
    const v: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      gap.target,
      gap.shoulder,
    );
    const across: number = v.x * v.x + v.z * v.z;
    if (across >= gap.reach * gap.reach) return null;
    const lift: number = v.y - Math.sqrt(gap.reach * gap.reach - across);
    if (lift <= 0) return null;
    if (lift + e > lever) return null;
    const degrees: number =
      ((Math.asin((lift + e) / lever) - laid) * 180) / Math.PI;
    return degrees > 0 && degrees <= room ? degrees : null;
  };
}
