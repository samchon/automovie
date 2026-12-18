import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieResult,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readHumanHeadTargetTolerance } from "../../head-placement/readHumanHeadTargetTolerance";

/**
 * Prepare the goal width measured along a world direction.
 *
 * Project box tolerances in the target's frame. With no positional tolerance,
 * the width is absent.
 */
export function prepareHumanReachVariationWidth(
  context: IAutoMovieMotionHumanActionContext,
  goal: IAutoMovieMotionHumanEffectorGoal,
  rotation: IAutoMovieQuaternion,
  direction: IAutoMovieVector3,
): IAutoMovieResult<number | undefined, IAutoMovieMotionError, null> {
  const position = goal.tolerance?.position;
  if (position === undefined) return { success: true, value: undefined };
  if (position.type === "ball") {
    const radius = readHumanHeadTargetTolerance(context, goal, 0);
    return radius.success ? { ...radius, value: 2 * radius.value } : radius;
  }
  const extent: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
    position.upper,
    position.lower,
  );
  const local: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
    AutoMovieCoreQuaternion.inverse(rotation),
    direction,
  );
  return {
    success: true,
    value: Math.abs(local.x) * extent.x +
      Math.abs(local.y) * extent.y +
      Math.abs(local.z) * extent.z,
  };
}
