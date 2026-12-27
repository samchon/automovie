import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieRecoveryMapPose } from "@automovie/interface";

import { RecoverySolverRefusal } from "../operation-results/RecoverySolverRefusal";
import { stepRecoveryRelativePose } from "./stepRecoveryRelativePose";

/**
 * Apply a left rotation in radians and two translation coefficients in the
 * supplied seed tangent basis. The length of the translation stays.
 */
export function stepRecoveryMapSeedPose(
  pose: IAutoMovieRecoveryMapPose,
  tangent: readonly (readonly [number, number, number])[],
  step: readonly number[],
): IAutoMovieRecoveryMapPose {
  const radius: number = AutoMovieGeometryMath.hypot(...pose.translation);
  if (radius <= 0)
    throw new RecoverySolverRefusal("singular", "camera-map: a zero translation has no direction");
  const result: IAutoMovieRecoveryMapPose = stepRecoveryRelativePose(
    pose,
    tangent,
    step,
  );
  for (let axis: number = 0; axis < 3; axis++) {
    result.translation[axis] =
      pose.translation[axis]! +
      radius * (result.translation[axis]! - pose.translation[axis]! / radius);
  }
  return result;
}
