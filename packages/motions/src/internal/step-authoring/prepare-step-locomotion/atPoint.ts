import type { IAutoMovieVector3 } from "@automovie/interface";

import type { Facing as PrepareStepLocomotionFacing } from "./Facing";
import { heading as prepareStepLocomotionHeading } from "./heading";

/** Facing for a turn without translation. */
export function atPoint(
  facing: PrepareStepLocomotionFacing,
  root: IAutoMovieVector3,
  yaw: number,
): number | undefined {
  if (facing === undefined) return undefined;
  if (facing.type === "yaw") return facing.yaw;
  const point: IAutoMovieVector3 = facing.toward;
  return root.x === point.x && root.z === point.z
    ? yaw
    : prepareStepLocomotionHeading(root, point);
}
