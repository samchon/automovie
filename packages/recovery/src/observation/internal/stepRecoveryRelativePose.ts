import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieRecoveryRelativePoseStep,
} from "@automovie/interface";

import { rotateRecoveryCameraFrame } from "./rotateRecoveryCameraFrame";

/*
 * Apply a five-coordinate local step while retaining a rotation and unit t. The
 * first three coordinates are a left rotation vector in radians; the final two
 * are coordinates in the supplied current translation tangent basis.
 */
export function stepRecoveryRelativePose(
  pose: IAutoMovieRecoveryRelativePoseStep.IPose,
  tangent: readonly (readonly [number, number, number])[],
  step: readonly number[],
): IAutoMovieRecoveryRelativePoseStep.IResult {
  if (step.length !== 5 || tangent.length !== 2)
    throw new Error("camera-refinement: five-coordinate step required");
  const rotation: number[] = rotateRecoveryCameraFrame(pose.rotation, step);
  const direction: AutoMovieVector3Tuple = [0, 0, 0];
  for (let at: number = 0; at < 3; at++)
    direction[at] =
      pose.translation[at]! +
      tangent[0]![at]! * step[3]! +
      tangent[1]![at]! * step[4]!;
  const norm: number = Math.hypot(...direction);
  if (norm <= 0)
    throw new Error("camera-refinement: nonrepresentable pose update");
  // A finite direction can have a length past binary64, so normalize it by its
  // largest component instead of dividing by an infinite norm.
  const translation: AutoMovieVector3Tuple =
    norm === Infinity
      ? AutoMovieEngineVector3.normalizeTuple(direction)
      : [direction[0] / norm, direction[1] / norm, direction[2] / norm];
  return { rotation, translation };
}
