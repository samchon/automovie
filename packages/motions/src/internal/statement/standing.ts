import type { IAutoMovieMotionPose } from "../../primitives/act/IAutoMovieMotionPose";
import type { IAutoMovieMotionStance } from "../../primitives/act/IAutoMovieMotionStance";

/** The stance of a part of an act, whose bearings and balance the whole act states. */
export function standing(pose: IAutoMovieMotionPose): IAutoMovieMotionStance {
  return { ...pose, bearings: [], balanced: [] };
}
