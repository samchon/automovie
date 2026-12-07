import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IWorkingSeatRidePlanWritten } from "./IWorkingSeatRidePlanWritten";

/**
 * A working ride's alternative borrows the carrier frame read by its author.
 */
export function workingSeatRidePlanWithFrame(
  posture: IAutoMovieMotionHumanPosture,
  frame: IAutoMovieRigidTransform,
): IWorkingSeatRidePlanWritten {
  return { posture, frame };
}
