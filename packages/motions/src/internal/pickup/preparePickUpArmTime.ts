import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import { prepareEncodeHumanArm } from "../arm-placement/prepareEncodeHumanArm";
import { prepareHumanArmSetup } from "../arm-trajectory/kinematics/prepareHumanArmSetup";
import { preparePickUpStroke } from "./preparePickUpStroke";

/**
 * The time an arm's stroke between two of its configurations takes at the
 * least, seconds: each of the arm planner's coordinates moved straight from
 * one to the other on one minimum-jerk profile within its own rate and
 * acceleration (`preparePickUpStroke`), the stroke as long as its slowest
 * coordinate's, as a synchronized point-to-point move takes the time of its
 * slowest joint (Berscheid and Kroeger 2021, Ruckig, RSS). A path the planner
 * bends, or turns through more of a coordinate on the way, takes longer,
 * which its own pace check reads.
 * Parameter body: The body.
 * Parameter side: The arm.
 * Returns: The seconds from one of the arm's configurations to another.
 */
export function preparePickUpArmTime(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (
  from: IAutoMovieMotionHumanArmClearance.IArm,
  to: IAutoMovieMotionHumanArmClearance.IArm,
) => number {
  const encode: ReturnType<typeof prepareEncodeHumanArm> =
    prepareEncodeHumanArm(prepareHumanArmSetup(body, side));
  const stroke: ReturnType<typeof preparePickUpStroke> = preparePickUpStroke();
  return (
    from: IAutoMovieMotionHumanArmClearance.IArm,
    to: IAutoMovieMotionHumanArmClearance.IArm,
  ): number => {
    const a: number[] = encode(from);
    const b: number[] = encode(to);
    let least: number = 0;
    for (let axis: number = 0; axis < a.length; ++axis)
      least = Math.max(least, stroke(axis, b[axis]! - a[axis]!));
    return least;
  };
}
