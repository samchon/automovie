import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { Joint as PrepareStepOverJoint } from "./Joint";

/** A joint's angles in a posture, zero when absent. */
export function angles(
  posture: IAutoMovieMotionHumanPosture,
  bone: PrepareStepOverJoint,
): IAutoMovieVector3 {
  const [x, y, z] = posture.joints[bone] ?? [0, 0, 0];
  return { x, y, z };
}
