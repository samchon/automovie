import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieJointConstraint,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import { readHumanBone } from "../../body-kinematics/readHumanBone";

/**
 * The hip's flexion range's upper bound, degrees: the range table's for the
 * body's thigh.
 */
export function hipRange(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): number {
  const bone: AutoMovieHumanoidBone =
    side === "left" ? "leftUpperLeg" : "rightUpperLeg";
  const constraint: IAutoMovieJointConstraint | null = AutoMovieEngineKinematics.getConstraint(
    bone,
    readHumanBone(body, bone)?.constraint ?? null,
  );
  return constraint?.flexion?.max ?? Infinity;
}
