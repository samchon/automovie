import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
} from "@automovie/interface";
import type { IAutoMovieRecoveryRelativePoseStep } from "../contracts";

import { RecoverySolverRefusal } from "../operation-results/RecoverySolverRefusal";
import { rotateRecoveryCameraFrame } from "./rotateRecoveryCameraFrame";

/** Applies a five-coordinate update to a relative pose. */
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
  const norm: number = AutoMovieGeometryMath.hypot(...direction);
  if (norm <= 0)
    throw new RecoverySolverRefusal("nonfinite", "camera-refinement: nonrepresentable pose update");
  // A finite direction can have a length past binary64, so normalize it by its
  // largest component instead of dividing by an infinite norm.
  const translation: AutoMovieVector3Tuple =
    norm === Infinity
      ? AutoMovieGeometryVector3.normalizeTuple(direction)
      : [direction[0] / norm, direction[1] / norm, direction[2] / norm];
  return { rotation, translation };
}
