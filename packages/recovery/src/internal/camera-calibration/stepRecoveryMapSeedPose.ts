import type { IAutoMovieRecoveryMapPose } from "@automovie/interface";

import { stepRecoveryRelativePose } from "./stepRecoveryRelativePose";

/**
 * Apply a left rotation in radians and two translation coefficients in the
 * supplied seed tangent basis.
 */
export function stepRecoveryMapSeedPose(
  pose: IAutoMovieRecoveryMapPose,
  tangent: readonly (readonly [number, number, number])[],
  step: readonly number[],
): IAutoMovieRecoveryMapPose {
  const radius: number = Math.hypot(...pose.translation);
  if (Math.abs(radius - 1) > 1e-10)
    throw new Error("camera-map: unit seed translation required");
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
